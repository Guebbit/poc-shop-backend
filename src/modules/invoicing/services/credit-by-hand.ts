/**
 * @module
 * `POST /orders/{id}/credit-notes`: staff issue a credit note for goods that came back or for a
 * goodwill amount. No money moves: a settled refund issues its own credit note, so this is for a
 * credit no refund will follow. The note stays inside what the invoice has left per VAT row, and a
 * request over it is refused, never capped.
 *
 * @see docs/modules/invoicing.md#issuing-a-document
 */

import type { CallerContext, CreateCreditNoteRequest } from '@types';
import {
    addMoney,
    NO_MONEY,
    scaleMoney,
    toDecimalString,
    toMinorUnits
} from '@domain-primitives/money';
import { t } from '@infrastructure/i18n';
import {
    fieldError,
    generateReject,
    generateSuccess,
    type ResponseReject,
    type ResponseSuccess
} from '@infrastructure/http/response';
import { recordAudit } from '@infrastructure/observability/audit';
import { invoicingAuditActions } from '../audit';
import type { CreditNoteDocument, InvoiceDocument } from '../model';
import { CreditOverRoomError, CreditOverUnitsError, issueCredit } from './issue-credit-note';
import { missingInvoice } from './missing';
import { findInvoiceForOrder } from './issue-invoice';

/**
 * Issue the credit document staff asked for.
 *
 * @param orderId - the order to credit
 * @param body - goods that came back, or a goodwill amount (one of them), and why
 * @param context - who acted, for the audit row
 * @returns the credit document, a 404 when the order has no invoice, or a 422 naming the field
 * @internal Freezes a numbered legal document on staff's decision: only the staff route calls it, behind `create:CreditNote`.
 */
export const issueCreditByHand = (
    orderId: string,
    body: CreateCreditNoteRequest,
    context: CallerContext
): Promise<ResponseSuccess<CreditNoteDocument> | ResponseReject> => {
    if ((body.goods === undefined) === (body.goodwillAmount === undefined))
        return Promise.resolve(
            generateReject(422, [fieldError('goods', t('invoicing.credit-nothing'))])
        );

    return findInvoiceForOrder(orderId).then((invoice) => {
        if (!invoice) return missingInvoice(orderId);
        return issueAgainst(invoice);
    });

    /**
     * The request checked against the invoice, then frozen.
     *
     * @param invoice - the live invoice of the order
     */
    function issueAgainst(invoice: InvoiceDocument) {
        const { currency } = invoice;
        const goods = body.goods?.map((returned) => ({
            ...returned,
            line: invoice.lines.find((line) => String(line.productId) === returned.productId)
        }));
        if (goods?.some((returned) => !returned.line))
            return generateReject(422, [fieldError('goods', t('invoicing.credit-goods-unknown'))]);

        const amount =
            body.goodwillAmount ??
            toDecimalString(
                addMoney(
                    NO_MONEY,
                    ...(goods ?? []).map((returned) =>
                        scaleMoney(
                            toMinorUnits(returned.line?.unitPrice, currency),
                            returned.quantity
                        )
                    )
                ),
                currency
            );

        return issueCredit({
            orderId,
            reason: goods ? 'return' : 'goodwill',
            amount,
            full: false,
            exact: true,
            ...(goods
                ? {
                      goods: {
                          lines: goods.map(({ productId, quantity }) => ({ productId, quantity })),
                          shipping: toDecimalString(NO_MONEY, currency)
                      }
                  }
                : {})
        }).then(
            (note) => {
                if (!note)
                    return generateReject(422, [
                        fieldError('goods', t('invoicing.credit-over-room'))
                    ]);
                recordAudit(context, {
                    action: invoicingAuditActions.ADMIN_CREDIT_NOTE_CREATED,
                    outcome: 'success',
                    targetType: 'credit_note',
                    targetId: String(note._id),
                    metadata: { orderId, reason: body.reason }
                });
                return generateSuccess(note);
            },
            (error: unknown) => {
                if (error instanceof CreditOverUnitsError)
                    return generateReject(422, [
                        fieldError('goods', t('invoicing.credit-over-units'))
                    ]);
                if (error instanceof CreditOverRoomError)
                    return generateReject(422, [
                        fieldError(
                            body.goods ? 'goods' : 'goodwillAmount',
                            t('invoicing.credit-over-room')
                        )
                    ]);
                throw error;
            }
        );
    }
};
