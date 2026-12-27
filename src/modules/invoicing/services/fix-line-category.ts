/**
 * @module
 * `POST /orders/{id}/invoice/line-category`: staff's fix for a line the tax point could not
 * categorise (`order.line_category_unresolved`). One step cancels the invoice and issues a new one
 * with that line at 0 % under the picked category (its gross kept, net and VAT re-split), and the
 * order's own line follows in the same transaction, so the two never disagree on VAT.
 *
 * A line whose VAT row also holds an amount with no product (goodwill, a refund with no goods, an
 * earlier reissue's adjustment) is refused with a 409: the fix would leave that amount at the old
 * VAT. The refusal opens a to-do that says what staff do instead.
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
import { ERROR_CODES } from '@api/error-codes';
import { withTransaction } from '@infrastructure/runtime/database';
import { toDecimalString } from '@domain-primitives/money';
import { enqueueOutboxEvent, nudgeOutbox } from '@kernel/outbox';
import { recordAudit } from '@infrastructure/observability/audit';
import { holds } from '@kernel/ability';
import { callerForSubject } from '@kernel/permissions';
import { lineCategoryFix } from '@modules/orders/friends/invoicing';
import { invoicingAuditActions } from '../audit';
import type { LineCategoryBlock } from '../domain';
import type { InvoiceDocument } from '../model';
import { INVOICING_LINE_CATEGORY_BLOCKED } from '../events';
import { LineCategoryBlockedError, reissueWithLineFix } from './correct-invoice';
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
 * What the 409 tells staff. The three steps only when every blocker is a note with no goods and no
 * refund behind it; any other blocker makes it the accountant's case, and no step is offered before
 * they are asked.
 *
 * @param invoice - the live invoice
 * @param block - what stands in the way
 */
const blockedMessage = (invoice: InvoiceDocument, block: LineCategoryBlock): string => {
    const notes = block.notes
        .filter((note) => note.reversible)
        .map(
            (note) =>
                `${note.number} (${toDecimalString(note.total, invoice.currency)} ${invoice.currency})`
        )
        .join(', ');
    const documents = [
        ...block.notes.filter((note) => !note.reversible).map((note) => note.number),
        ...(block.adjustment === undefined ? [] : [invoice.number])
    ].join(', ');
    if (!documents) return t('invoicing.line-category-blocked', { notes });
    const accountant = t('invoicing.line-category-blocked-accountant', { documents });
    return notes
        ? `${accountant} ${t('invoicing.line-category-blocked-also', { notes })}`
        : accountant;
};

/**
 * The 409 for a fix that would leave an amount with no product at the old VAT, after telling staff
 * through a to-do. The event is written in a transaction of its own: the correction's aborted.
 *
 * @param invoice - the live invoice
 * @param body - what staff asked
 * @param line - the invoice line staff asked to fix
 * @param blocked - what stands in the way
 */
const blockedRefusal = (
    invoice: InvoiceDocument,
    body: FixLineCategoryRequest,
    line: InvoiceDocument['lines'][number],
    { block }: LineCategoryBlockedError
): Promise<ResponseReject> => {
    const orderId = String(invoice.orderId);
    return withTransaction((session) =>
        enqueueOutboxEvent(
            INVOICING_LINE_CATEGORY_BLOCKED,
            {
                orderId,
                invoiceId: String(invoice._id),
                invoiceNumber: invoice.number,
                productId: body.productId,
                category: body.category,
                title: line.title,
                rate: line.taxRate,
                currency: invoice.currency,
                notes: block.notes.map((note) => ({
                    id: note.id,
                    number: note.number,
                    amount: toDecimalString(note.amount, invoice.currency),
                    total: toDecimalString(note.total, invoice.currency),
                    reversible: note.reversible
                })),
                ...(block.adjustment === undefined
                    ? {}
                    : { adjustment: toDecimalString(block.adjustment, invoice.currency) })
            },
            orderId,
            session
        )
    ).then(() => {
        nudgeOutbox();
        return generateReject(409, [
            {
                code: ERROR_CODES.ORDER_INVOICE_LINE_ALREADY_DISCOUNTED,
                message: blockedMessage(invoice, block)
            }
        ]);
    });
};

/**
 * Reissue the order's invoice with one line under the picked category.
 *
 * @param orderId - the order whose invoice is reissued
 * @param body - the line (by product), its category and, for `E`, the reason's key
 * @param authContext - the caller, to see whether they may pick `E`
 * @param context - who acted, for the audit row
 * @returns the new invoice, a 404 when the order has no invoice, a 409 when an amount with no product
 *   sits on the line's VAT row, or a 422 naming the field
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
        const fixed = invoice.lines.find((line) => String(line.productId) === body.productId);
        if (!fixed)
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
                },
                (error: unknown) => {
                    if (error instanceof LineCategoryBlockedError)
                        return blockedRefusal(invoice, body, fixed, error);
                    throw error;
                }
            );
        });
    });
};
