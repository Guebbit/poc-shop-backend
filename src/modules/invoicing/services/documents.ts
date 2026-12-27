/**
 * @module
 * The staff view of an order's tax documents: the list, one row, and the send-again. Each row is
 * the same shape whatever the document is (an invoice, a sale record, a credit note, a credit
 * record, a debit note, a debit record), with its sending status when the document is one the
 * network receives. A credit-side row also says why it was issued, what it took back, whether it
 * was reversed and whether staff may reverse it.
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
import { isReversibleNote } from '../domain';
import type {
    CreditNoteDocument,
    DebitNoteDocument,
    InvoiceDocument,
    Transmission
} from '../model';
import type { InvoiceDocumentKind } from '../pii';
import { invoicingRepository } from '../repository';
import { frozenLinesOf } from './figures';
import { missingDocument } from './missing';
import { transmitDocument } from './transmission';

/** Whether staff may send a document again: an invoice the network rejected as never issued. */
const isSendable = (transmission: Transmission | undefined): boolean =>
    transmission?.status === 'rejected' && transmission.rejectionKind === 'never_issued';

/** The two facts that decide whether staff may reverse a credit note now: the live invoice, and the notes already reversed. */
interface ReversalState {
    liveInvoiceId: string | undefined;
    reversedIds: ReadonlySet<string>;
}

/**
 * The order's reversal state, read once for the row or the list.
 * @param orderId - the order whose live invoice and reversed notes are read
 */
export const reversalStateOf = (orderId: string): Promise<ReversalState> =>
    Promise.all([
        invoicingRepository.findInvoiceByOrderId(orderId),
        invoicingRepository.findReversedCreditNoteIds(orderId)
    ]).then(([live, reversed]) => ({
        liveInvoiceId: live ? String(live._id) : undefined,
        reversedIds: new Set(reversed)
    }));

/**
 * Whether staff may reverse a credit note now: the rule of the note itself, on the live invoice, not reversed yet.
 * @param note - the credit note or credit record
 * @param state - the order's reversal state
 */
export const reversibleIn = (note: CreditNoteDocument, state: ReversalState): boolean =>
    String(note.invoiceId) === state.liveInvoiceId &&
    !state.reversedIds.has(String(note._id)) &&
    isReversibleNote({ reason: note.reason, refundId: note.refundId, lines: frozenLinesOf(note) });

/**
 * The products a credit note took back. Counted by `returnedUnits`, never `quantity`, which is 1 on a
 * cut line whatever came back.
 *
 * @param note - the credit note or credit record
 * @returns one entry per goods line, in line order; empty when it names no product
 */
export const goodsOf = (note: CreditNoteDocument): NonNullable<OrderDocumentRow['goods']> =>
    frozenLinesOf(note).flatMap(({ productId, title, returnedUnits }) =>
        productId === undefined || returnedUnits === undefined
            ? []
            : [{ productId, title, units: returnedUnits }]
    );

/**
 * One stored document as a row of the staff list.
 *
 * @param document - the stored document
 * @param options - `reversible`: whether staff may reverse it, and `reversed`: whether a debit note
 *   cancelled it (both of a credit note or credit record only); `transmission`: its delivery state to
 *   show, when it differs from the stored one
 */
export const rowOf = (
    document: InvoiceDocument | CreditNoteDocument | DebitNoteDocument,
    {
        reversible,
        reversed,
        transmission = document.transmission
    }: { reversible: boolean; reversed: boolean; transmission?: Transmission | undefined }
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
    // Narrowed by the kind: only the credit side says why it was issued and what it took back.
    ...(document.kind === 'credit_note' || document.kind === 'credit_record'
        ? { reason: document.reason, goods: goodsOf(document), reversed }
        : {}),
    sendable: isSendable(transmission),
    reversible
});

/** A document found by id, with the collection it was found in. */
type FoundDocument = NonNullable<
    Awaited<ReturnType<typeof invoicingRepository.findDocumentOfOrder>>
>;

/**
 * A found document as a row. Only a credit note reads the order's reversal state.
 *
 * @param orderId - the order the document belongs to
 * @param found - the document and its collection
 * @param transmission - its delivery state to show, when it differs from the stored one
 */
const rowOfFound = (
    orderId: string,
    found: FoundDocument,
    transmission?: Transmission
): Promise<OrderDocumentRow> =>
    found.collection === 'credit-note'
        ? reversalStateOf(orderId).then((state) =>
              rowOf(found.document, {
                  reversible: reversibleIn(found.document, state),
                  reversed: state.reversedIds.has(String(found.document._id)),
                  transmission
              })
          )
        : Promise.resolve(
              rowOf(found.document, { reversible: false, reversed: false, transmission })
          );

/** What the audit row of a send names the document as. */
const AUDIT_TARGETS = {
    invoice: 'invoice',
    'credit-note': 'credit_note',
    'debit-note': 'debit_note'
} as const satisfies Record<InvoiceDocumentKind, string>;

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
            invoicingRepository.findCreditNotesByOrderId(orderId),
            invoicingRepository.findDebitNotesByOrderId(orderId),
            reversalStateOf(orderId)
        ]).then(([invoices, notes, debits, state]) =>
            generateSuccess(
                [...invoices, ...notes, ...debits]
                    .toSorted((a, b) => a.issuedAt.getTime() - b.issuedAt.getTime())
                    .map((document) =>
                        rowOf(document, {
                            reversible:
                                (document.kind === 'credit_note' ||
                                    document.kind === 'credit_record') &&
                                reversibleIn(document, state),
                            reversed: state.reversedIds.has(String(document._id))
                        })
                    )
            )
        );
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
                  found
                      ? rowOfFound(orderId, found).then((row) => generateSuccess(row))
                      : missingDocument(orderId)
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
                      targetType: AUDIT_TARGETS[collection],
                      targetId: documentId
                  });
                  return rowOfFound(orderId, found, transmission).then((row) =>
                      generateSuccess(row)
                  );
              });
          })
        : missingDocument(orderId);
