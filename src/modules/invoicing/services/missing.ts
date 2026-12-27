/**
 * @module
 * The 404s a document route answers when an order has no invoice or no such document. An order that
 * is not there answers `orders.not-found` instead, the one answer a malformed order id gets too, so
 * nothing tells the two apart.
 */
import { ERROR_CODES } from '@api/error-codes';
import { generateReject, type ResponseReject } from '@infrastructure/http/response';
import { t } from '@infrastructure/i18n';
import { orderService } from '@modules/orders';

/**
 * The refusal for an order that has no invoice.
 *
 * @param orderId - the order the route was asked about
 * @returns a 404 `ORDER_INVOICE_NOT_ISSUED`, or the plain order 404 when the order is unknown
 */
export const missingInvoice = (orderId: string): Promise<ResponseReject> =>
    orderService.getById(orderId).then((order) =>
        order
            ? generateReject(404, [
                  {
                      code: ERROR_CODES.ORDER_INVOICE_NOT_ISSUED,
                      message: t('invoicing.not-issued')
                  }
              ])
            : generateReject(404, [t('orders.not-found')])
    );

/**
 * The refusal for a document the order does not have.
 *
 * @param orderId - the order the route was asked about
 * @returns a 404 "no such document", or the plain order 404 when the order is unknown
 */
export const missingDocument = (orderId: string): Promise<ResponseReject> =>
    orderService
        .getById(orderId)
        .then((order) =>
            generateReject(404, [t(order ? 'invoicing.document-not-found' : 'orders.not-found')])
        );

/**
 * The refusal for a credit note the caller may not see, or that the order does not have.
 *
 * @returns a 404 `ORDER_CREDIT_NOTE_NOT_ISSUED`
 */
export const creditNoteNotIssued = (): ResponseReject =>
    generateReject(404, [
        {
            code: ERROR_CODES.ORDER_CREDIT_NOTE_NOT_ISSUED,
            message: t('invoicing.credit-note-not-issued')
        }
    ]);
