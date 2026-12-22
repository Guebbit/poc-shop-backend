/**
 * @module
 * The one place this module's frozen documents become JSON — `POST /account/export`'s own
 * section, and the credit-note list. Every other read this module serves answers a rendered PDF
 * (`get-order-invoice.ts`, `get-order-credit-note.ts`), never the frozen document itself.
 */

import { padDecimal } from '@domain-primitives/money';
import type { CreditNoteSummary, OrderDocument } from '@types';
import type { InvoiceDocument, CreditNoteDocument } from './model';

/** One issued document, in export-wire shape — never the full internal document. */
export interface ExportedDocument {
    orderId: string;
    number: string;
    issuedAt: Date;
    currency: string;
    grandTotal: string;
}

/** Formats a frozen invoice or credit note for the export envelope. */
export const presentExportedDocument = (
    document: InvoiceDocument | CreditNoteDocument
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
    sendable: false
});
