/**
 * @module
 * `POST /orders/{id}/invoice/line-category`: staff's fix for a line the tax point could not
 * categorise (`order.line_category_unresolved`). One step cancels the invoice and issues a new one
 * with that line at 0 % under the picked category (its gross kept, net and VAT re-split), and the
 * order's own line follows in the same transaction, so the two never disagree on VAT.
 *
 * `E` and its reason belong to whoever holds `read:TaxRule`: the exemption list is the tax rules'
 * to read. Anybody else may pick `Z` only.
 *
 * @see docs/modules/invoicing.md#correcting-the-buyer
 */

import type { AuthContext, CallerContext, FixLineCategoryRequest } from '@types';
import { t } from '@infrastructure/i18n';
import {
    fieldError,
    generateReject,
    generateSuccess,
    type ResponseReject,
    type ResponseSuccess
} from '@infrastructure/http/response';
import { recordAudit } from '@infrastructure/observability/audit';
import { holds } from '@kernel/ability';
import { callerForSubject } from '@kernel/permissions';
import { lineCategoryFix } from '@modules/orders/friends/invoicing';
import { invoicingAuditActions } from '../audit';
import type { InvoiceDocument } from '../model';
import { reissueWithLineFix } from './correct-invoice';
import { findInvoiceForOrder } from './issue-invoice';
import { missingInvoice } from './missing';

/**
 * The 422 for a request that cannot be a fix, or `undefined` when it can.
 *
 * @param body - what staff asked
 * @param mayExempt - whether the caller holds `read:TaxRule`
 */
const refusal = (body: FixLineCategoryRequest, mayExempt: boolean): ResponseReject | undefined => {
    if (body.category === 'E' && !mayExempt)
        return generateReject(422, [
            fieldError('category', t('invoicing.category-exempt-refused'))
        ]);
    if (body.category === 'E' && body.reasonKey === undefined)
        return generateReject(422, [
            fieldError('reasonKey', t('invoicing.category-reason-required'))
        ]);
    if (body.category === 'Z' && body.reasonKey !== undefined)
        return generateReject(422, [
            fieldError('reasonKey', t('invoicing.category-reason-refused'))
        ]);
    return undefined;
};

/**
 * Reissue the order's invoice with one line under the picked category.
 *
 * @param orderId - the order whose invoice is reissued
 * @param body - the line (by product), its category and, for `E`, the reason's key
 * @param authContext - the caller, to see whether they may pick `E`
 * @param context - who acted, for the audit row
 * @returns the new invoice, a 404 when the order has no invoice, or a 422 naming the field
 * @internal Freezes two numbered legal documents on staff's decision: only the staff route calls it, behind `create:CreditNote`.
 */
export const fixLineCategory = (
    orderId: string,
    body: FixLineCategoryRequest,
    authContext: AuthContext | undefined,
    context: CallerContext
): Promise<ResponseSuccess<InvoiceDocument> | ResponseReject> => {
    const refused = refusal(
        body,
        authContext !== undefined &&
            holds(callerForSubject(authContext, 'TaxRule'), 'read', 'TaxRule')
    );
    if (refused) return Promise.resolve(refused);

    return findInvoiceForOrder(orderId).then((invoice) => {
        if (!invoice) return missingInvoice(orderId);
        if (invoice.lines.every((line) => String(line.productId) !== body.productId))
            return generateReject(422, [fieldError('productId', t('invoicing.line-not-found'))]);

        // The reason must be worded as it was in force on the invoice's own day.
        return lineCategoryFix(body.category, body.reasonKey, invoice.issuedAt).then((fix) => {
            if (!fix)
                return generateReject(422, [
                    fieldError('reasonKey', t('invoicing.category-reason-unknown'))
                ]);
            return reissueWithLineFix(invoice, { productId: body.productId, fix }).then(
                (issued) => {
                    if (!issued)
                        return generateReject(422, [
                            fieldError('productId', t('invoicing.category-nothing-left'))
                        ]);
                    recordAudit(context, {
                        action: invoicingAuditActions.ADMIN_INVOICE_LINE_CATEGORY_FIXED,
                        outcome: 'success',
                        targetType: 'invoice',
                        targetId: String(issued._id),
                        metadata: { orderId, productId: body.productId, category: body.category }
                    });
                    return generateSuccess(issued);
                }
            );
        });
    });
};
