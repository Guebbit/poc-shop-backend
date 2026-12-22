/**
 * @module
 * The staff view of an order's tax documents: the list, one row, and the send-again. Each row is
 * the same shape whatever the document is (an invoice, a sale record, a credit note, a credit
 * record), with its sending status when the document is one the network receives.
 *
 * @see docs/modules/invoicing.md#documents
 */

import type { CallerContext, OrderDocument as OrderDocumentRow } from '@types';
import { ERROR_CODES } from '@api/error-codes';
import { padDecimal } from '@domain-primitives/money';
import { t } from '@infrastructure/i18n';
import {
    generateReject,
    generateSuccess,
    type ResponseReject,
    type ResponseSuccess
} from '@infrastructure/http/response';
import { recordAudit } from '@infrastructure/observability/audit';
import { isObjectIdString } from '@infrastructure/persistence/create-repository';
import { orderService } from '@modules/orders';
import { invoicingAuditActions } from '../audit';
import type { CreditNoteDocument, InvoiceDocument, Transmission } from '../model';
import type { InvoiceDocumentKind } from '../pii';
import { invoicingRepository } from '../repository';
import { missingDocument } from './missing';
import { transmitDocument } from './transmission';

/** Whether staff may send a document again: an invoice the network rejected as never issued. */
const isSendable = (transmission: Transmission | undefined): boolean =>
    transmission?.status === 'rejected' && transmission.rejectionKind === 'never_issued';

/**
 * One stored document as a row of the staff list.
 *
 * @param document - the stored document
 * @param transmission - its delivery state to show, when it differs from the stored one
 */
const rowOf = (
    document: InvoiceDocument | CreditNoteDocument,
    transmission: Transmission | undefined = document.transmission
): OrderDocumentRow => ({
    id: String(document._id),
    kind: document.kind,
    number: document.number,
    issuedAt: document.issuedAt.toISOString(),
    currency: document.currency,
    grandTotal: padDecimal(document.grandTotal, document.currency),
    ...(transmission
        ? {
              transmission: {
                  status: transmission.status,
                  attempts: transmission.attempts,
                  ...(transmission.rejectionKind === undefined
                      ? {}
                      : { rejectionKind: transmission.rejectionKind }),
                  ...(transmission.rejectionReason === undefined
                      ? {}
                      : { rejectionReason: transmission.rejectionReason })
              }
          }
        : {}),
    sendable: isSendable(transmission)
});

/**
 * Every document of an order, oldest first.
 *
 * @param orderId - the order whose documents are listed
 * @returns the rows, or a 404 for an unknown order
 */
export const listOrderDocuments = (
    orderId: string
): Promise<ResponseSuccess<OrderDocumentRow[]> | ResponseReject> =>
    orderService.getById(orderId).then((order) => {
        if (!order) return generateReject(404, [t('orders.not-found')]);
        return Promise.all([
            invoicingRepository.findInvoicesByOrderId(orderId),
            invoicingRepository.findCreditNotesByOrderId(orderId)
        ]).then(([invoices, notes]) => {
            return generateSuccess(
                [...invoices, ...notes]
                    .toSorted((a, b) => a.issuedAt.getTime() - b.issuedAt.getTime())
                    .map((document) => rowOf(document))
            );
        });
    });

/**
 * One document of the order, as a row.
 *
 * @param orderId - the order the document must belong to
 * @param documentId - the document; unchecked, since a malformed id answers 404 like an unknown one
 */
export const getOrderDocument = (
    orderId: string,
    documentId: string
): Promise<ResponseSuccess<OrderDocumentRow> | ResponseReject> =>
    isObjectIdString(documentId)
        ? invoicingRepository
              .findDocumentOfOrder(orderId, documentId)
              .then<ResponseSuccess<OrderDocumentRow> | ResponseReject>((found) =>
                  found ? generateSuccess(rowOf(found.document)) : missingDocument(orderId)
              )
        : missingDocument(orderId);

/**
 * Send a document to the e-invoice network again, with the same number and date.
 *
 * @param orderId - the order the document must belong to
 * @param documentId - the document to send, by its `_id`
 * @param context - who acted, for the audit row
 * @returns the document row with its new state, a 404, or a 409 when the document is not sendable
 * @internal Hands a frozen legal document to the network: only the staff route calls it, behind `updateAll:Order` and `readAll:Payment`.
 */
export const sendOrderDocument = (
    orderId: string,
    documentId: string,
    context: CallerContext
): Promise<ResponseSuccess<OrderDocumentRow> | ResponseReject> =>
    isObjectIdString(documentId)
        ? invoicingRepository.findDocumentOfOrder(orderId, documentId).then((found) => {
              if (!found) return missingDocument(orderId);
              if (!isSendable(found.document.transmission))
                  return generateReject(409, [
                      {
                          code: ERROR_CODES.ORDER_DOCUMENT_NOT_SENDABLE,
                          message: t('invoicing.document-not-sendable')
                      }
                  ]);
              const collection: InvoiceDocumentKind = found.collection;
              return transmitDocument(collection, found.document).then((transmission) => {
                  recordAudit(context, {
                      action: invoicingAuditActions.ADMIN_DOCUMENT_SENT,
                      outcome: 'success',
                      targetType: collection === 'invoice' ? 'invoice' : 'credit_note',
                      targetId: documentId
                  });
                  return generateSuccess(rowOf(found.document, transmission));
              });
          })
        : missingDocument(orderId);
