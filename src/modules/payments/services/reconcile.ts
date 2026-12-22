/**
 * @module
 * Staff marking a payment refunded past what was paid as understood. Nothing moves: the payment
 * is stamped with who, when and the excess it covered, and leaves the attention list until a later
 * refund grows the excess past that.
 *
 * @see docs/modules/payments-staff-and-retention.md#the-attention-list
 */

import { t } from '@infrastructure/i18n';
import {
    generateReject,
    generateSuccess,
    type ResponseReject,
    type ResponseSuccess
} from '@infrastructure/http/response';
import { recordAudit } from '@infrastructure/observability/audit';
import { ERROR_CODES } from '@api/error-codes';
import type { AuthContext, CallerContext } from '@types';
import { toDecimalString } from '@domain-primitives/money';
import { paymentsAuditActions } from '../audit';
import { isReconcilable, refundedPastPaidBy } from '../domain';
import type { PaymentDocument } from '../model';
import { paymentRepository } from '../repository';
import { paymentNotFound } from './errors';
import { callerScope } from './scope';

/** The 409 for a payment that is not refunded past what was paid, or whose excess staff already covered. */
const notReconcilable = (): ResponseReject =>
    generateReject(409, [
        {
            code: ERROR_CODES.PAYMENT_NOT_RECONCILABLE,
            message: t('payments.not-reconcilable')
        }
    ]);

/**
 * `POST /payments/:id/reconcile`. The conditional write is the guard: a payment reconciled
 * meanwhile, or whose refunds changed, answers the same 409.
 *
 * @param paymentId - the payment to stamp
 * @param reason - why the excess is understood, kept in the audit row
 * @param authContext - the staff member; their id is the stamp's `reconciledBy`
 * @param context - the operator, audited
 * @returns the payment as it now stands, or the 404 / 409
 * @internal A guarded step: the route's `updateAll:Payment` check has already run, so it is never published.
 */
export const markReconciled = (
    paymentId: string,
    reason: string,
    authContext: AuthContext,
    context: CallerContext
): Promise<ResponseSuccess<PaymentDocument> | ResponseReject> =>
    paymentRepository.findByIdScoped(paymentId, callerScope(authContext)).then((payment) => {
        if (!payment) return paymentNotFound();
        if (!isReconcilable(payment)) return notReconcilable();
        return paymentRepository
            .markReconciled(paymentId, authContext.id, new Date())
            .then((final) => {
                if (!final) return notReconcilable();
                recordAudit(context, {
                    action: paymentsAuditActions.PAYMENT_RECONCILED,
                    outcome: 'success',
                    targetType: 'order',
                    targetId: String(final.orderId),
                    metadata: {
                        paymentId,
                        excess: toDecimalString(refundedPastPaidBy(final), final.currency),
                        reason
                    }
                });
                return generateSuccess(final, 200);
            });
    });
