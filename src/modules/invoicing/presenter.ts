/**
 * @module
 * The one place this module's frozen documents become JSON — `POST /account/export`'s own
 * section, and the credit-note and debit-note lists. Every other read this module serves answers a rendered PDF
 * (`get-order-invoice.ts`, `get-order-credit-note.ts`), never the frozen document itself.
 */

import { padDecimal } from '@domain-primitives/money';
import type { CreditNoteSummary, DebitNoteSummary, OrderDocument } from '@types';
import type { InvoiceDocument, CreditNoteDocument, DebitNoteDocument } from './model';

/** One issued document, in export-wire shape — never the full internal document. */
export interface ExportedDocument {
    orderId: string;
    number: string;
    issuedAt: Date;
    currency: string;
    grandTotal: string;
}

/** Formats a frozen invoice, credit note or debit note for the export envelope. */
export const presentExportedDocument = (
    document: InvoiceDocument | CreditNoteDocument | DebitNoteDocument
): ExportedDocument => ({
    orderId: String(document.orderId),
    number: document.number,
    issuedAt: document.issuedAt,
    currency: document.currency,
    grandTotal: padDecimal(document.grandTotal, document.currency)
});

/** Formats a credit note as one row of the per-order list. */
export const presentCreditNoteSummary = (creditNote: CreditNoteDocument): CreditNoteSummary => ({
    id: String(creditNote._id),
    number: creditNote.number,
    issuedAt: creditNote.issuedAt.toISOString(),
    currency: creditNote.currency,
    grandTotal: padDecimal(creditNote.grandTotal, creditNote.currency),
    kind: creditNote.kind,
    reason: creditNote.reason,
    ...(creditNote.refundId === undefined ? {} : { refundId: creditNote.refundId })
});

/** Formats a debit note as one row of the per-order list. */
export const presentDebitNoteSummary = (debitNote: DebitNoteDocument): DebitNoteSummary => ({
    id: String(debitNote._id),
    number: debitNote.number,
    issuedAt: debitNote.issuedAt.toISOString(),
    currency: debitNote.currency,
    grandTotal: padDecimal(debitNote.grandTotal, debitNote.currency),
    kind: debitNote.kind,
    creditNoteId: String(debitNote.reversesCreditNoteId),
    creditNoteNumber: debitNote.reversesCreditNoteNumber
});

/** Formats a freshly issued invoice as the staff document row the line-category route answers. */
export const presentInvoiceRow = (invoice: InvoiceDocument): OrderDocument => ({
    id: String(invoice._id),
    kind: invoice.kind,
    number: invoice.number,
    issuedAt: invoice.issuedAt.toISOString(),
    currency: invoice.currency,
    grandTotal: padDecimal(invoice.grandTotal, invoice.currency),
    ...(invoice.transmission
        ? {
              transmission: {
                  status: invoice.transmission.status,
                  attempts: invoice.transmission.attempts
              }
          }
        : {}),
    sendable: false,
    reversible: false
});
