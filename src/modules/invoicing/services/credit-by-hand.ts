/**
 * @module
 * `POST /orders/{id}/credit-notes`: staff issue a credit note for goods that came back or for a
 * goodwill amount. No money moves: a refund, when there is one, is made on the payment. The note
 * stays inside what the invoice has left per VAT row, and a request over it is refused, never capped.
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
import { returnedUnitsOf } from '../domain';
import { invoicingRepository } from '../repository';
import { frozenLinesOf } from './figures';
import type { CreditNoteDocument, InvoiceDocument } from '../model';
import { CreditOverRoomError, issueCredit } from './issue-credit-note';
import { missingInvoice } from './missing';
import { findInvoiceForOrder } from './issue-invoice';

/**
 * Whether the request returns more units of a product than the invoice has left: the units on its
 * lines, less what earlier credit notes took back, summed over every line of the request.
 *
 * @param invoice - the invoice being credited
 * @param goods - the returned goods asked for
 * @param notes - the credit notes already issued against the invoice
 */
const asksMoreUnitsThanLeft = (
    invoice: { lines: readonly { productId?: unknown; quantity: number }[] },
    goods: readonly { productId: string; quantity: number }[],
    notes: readonly CreditNoteDocument[]
): boolean => {
    const taken = returnedUnitsOf(notes.map((note) => ({ lines: frozenLinesOf(note) })));
    const asked = new Map<string, number>();
    for (const { productId, quantity } of goods)
        asked.set(productId, (asked.get(productId) ?? 0) + quantity);
    return [...asked].some(([productId, units]) => {
        const invoiced = invoice.lines
            .filter((line) => String(line.productId) === productId)
            .reduce((sum, line) => sum + line.quantity, 0);
        return units > invoiced - (taken.get(productId) ?? 0);
    });
};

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
        return invoicingRepository
            .findCreditNotesByInvoiceId(invoice._id)
            .then((notes) => issueAgainst(invoice, notes));
    });

    /**
     * The request checked against the invoice and the notes already issued, then frozen.
     *
     * @param invoice - the live invoice of the order
     * @param notes - the credit notes already issued against it
     */
    function issueAgainst(invoice: InvoiceDocument, notes: readonly CreditNoteDocument[]) {
        const { currency } = invoice;
        const goods = body.goods?.map((returned) => ({
            ...returned,
            line: invoice.lines.find((line) => String(line.productId) === returned.productId)
        }));
        if (goods?.some((returned) => !returned.line))
            return generateReject(422, [fieldError('goods', t('invoicing.credit-goods-unknown'))]);
        if (body.goods && asksMoreUnitsThanLeft(invoice, body.goods, notes))
            return generateReject(422, [fieldError('goods', t('invoicing.credit-over-room'))]);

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
