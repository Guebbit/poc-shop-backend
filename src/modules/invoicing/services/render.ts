/**
 * @module
 * Turning a frozen invoice, credit note or debit note into its PDF bytes — the one place any document
 * reaches {@link resolveEInvoicingProvider}, so a controller never has to know the port exists.
 *
 * Rendered on the FIRST download, not at issue (an invoice nobody opens costs no Chromium and no
 * disk), then kept on disk for `NODE_INVOICE_PDF_RETENTION_DAYS` and streamed from there. The
 * frozen data in Mongo is the record; the stored file is a regenerable copy.
 */

import { logger } from '@infrastructure/adapters/logger';
import { readDocument, writeDocument } from '../providers/document-store';
import { invoicingConfig } from '../config';
import { decryptInvoiceParty, type InvoiceDocumentKind } from '../pii';
import { resolveEInvoicingProvider } from '../providers';
import type { EInvoicingDocument, EInvoicingDocumentKind } from '../providers';
import type { InvoiceDocument, CreditNoteDocument, DebitNoteDocument } from '../model';

/** The port's kind of each stored kind. */
const EINVOICING_KIND = {
    invoice: 'invoice',
    sale_record: 'saleRecord',
    credit_note: 'creditNote',
    credit_record: 'creditRecord',
    debit_note: 'debitNote',
    debit_record: 'debitRecord'
} as const satisfies Record<
    InvoiceDocument['kind'] | CreditNoteDocument['kind'] | DebitNoteDocument['kind'],
    EInvoicingDocumentKind
>;

/**
 * A frozen document as the provider port needs it — see `FrozenTaxDocument`. The one place the
 * stored address is decrypted: a render or a send is the only reader of its plaintext.
 *
 * @param document - the stored invoice, sale record, credit note, credit record, debit note or debit record
 * @param kind - which collection holds `document`, for the address's AAD
 */
export const einvoicingDocumentOf = (
    document: InvoiceDocument | CreditNoteDocument | DebitNoteDocument,
    kind: InvoiceDocumentKind
): EInvoicingDocument => ({
    id: String(document._id),
    kind: EINVOICING_KIND[document.kind],
    // Narrowed by the kind: only the credit side and the debit side name the invoice they belong to.
    ...(document.kind === 'credit_note' || document.kind === 'credit_record'
        ? {
              reversalOf: {
                  number: document.invoiceNumber,
                  reason: document.reason,
                  ...(document.returnCode === undefined ? {} : { returnCode: document.returnCode })
              }
          }
        : {}),
    ...(document.kind === 'debit_note' || document.kind === 'debit_record'
        ? {
              debitOf: {
                  invoiceNumber: document.invoiceNumber,
                  creditNoteNumber: document.reversesCreditNoteNumber,
                  reason: document.reason,
                  ...(document.returnCode === undefined ? {} : { returnCode: document.returnCode })
              }
          }
        : {}),
    number: document.number,
    issuedAt: document.issuedAt,
    timezone: document.timezone,
    currency: document.currency,
    locale: document.locale,
    orderNumber: document.orderNumber,
    billingAddress: document.billingAddress
        ? decryptInvoiceParty(document.billingAddress, kind, document._id)
        : undefined,
    buyerErasedAt: document.buyerErasedAt,
    seller: document.seller,
    lines: document.lines,
    shippingCost: document.shippingCost,
    netTotal: document.netTotal,
    taxTotal: document.taxTotal,
    shippingNetAmount: document.shippingNetAmount,
    shippingTaxAmount: document.shippingTaxAmount,
    taxSummary: document.taxSummary,
    shippingByRate: document.shippingByRate,
    grandTotal: document.grandTotal,
    stampDuty: document.stampDuty,
    digitalSale: document.digitalSale,
    transmission: document.transmission
});

/**
 * The stored copy of a document, or `undefined` when there is none or it cannot be read — a read
 * error must never fail a download, so it falls back to rendering and says so in the log.
 * @param name - the stored name, e.g. `invoice-<id>.pdf`
 */
const readStored = (name: string): Promise<Buffer | undefined> =>
    readDocument(name).catch((error: unknown) => {
        // Stryker disable next-line all
        logger.warn({
            message: 'A stored document could not be read; rendering it.',
            name,
            error
        });
        return undefined;
    });

/**
 * Keep a fresh render for the next download. A failing store (a full disk) never fails this one:
 * the bytes are handed back whether or not they were kept.
 * @param name - the stored name, e.g. `invoice-<id>.pdf`
 * @param bytes - the rendered document
 */
const storeBestEffort = (name: string, bytes: Buffer): Promise<Buffer> =>
    writeDocument(name, bytes).then(
        () => bytes,
        (error: unknown) => {
            // Stryker disable next-line all
            logger.warn({ message: 'A rendered document could not be stored.', name, error });
            return bytes;
        }
    );

/**
 * The stored copy of a document, or a fresh render that is then stored. `0` retention stores
 * nothing: always a render. Two simultaneous first downloads both render, which is harmless: the
 * bytes are the same, and the store's write is atomic.
 *
 * @param name - the stored name, e.g. `invoice-<id>.pdf`
 * @param render - renders the document from its frozen row
 */
const storedOrRendered = (name: string, render: () => Promise<Buffer>): Promise<Buffer> => {
    if (invoicingConfig().NODE_INVOICE_PDF_RETENTION_DAYS === 0) return render();

    return readStored(name).then(
        (stored) => stored ?? render().then((bytes) => storeBestEffort(name, bytes))
    );
};

/**
 * The name a document's PDF is stored under.
 *
 * @param kind - which collection holds the document
 * @param id - the document's own `_id`
 */
export const storedDocumentName = (kind: InvoiceDocumentKind, id: unknown): string =>
    `${kind}-${String(id)}.pdf`;

/**
 * Renders one issued invoice's PDF — every render reads the same frozen row, so two downloads of
 * the same invoice always produce byte-identical copies (barring a provider upgrade), and the
 * second is the stored one, unless retention is 0 (`NODE_INVOICE_PDF_RETENTION_DAYS`).
 * @param invoice - the invoice to render
 * @returns the rendered artefact's bytes
 */
export const renderInvoicePdf = (invoice: InvoiceDocument): Promise<Buffer> =>
    storedOrRendered(storedDocumentName('invoice', invoice._id), () =>
        resolveEInvoicingProvider().render(einvoicingDocumentOf(invoice, 'invoice'))
    );

/**
 * Renders one issued credit note's (or credit record's) PDF, printing which invoice it reverses.
 * @param creditNote - the credit note to render
 * @returns the rendered artefact's bytes
 */
export const renderCreditNotePdf = (creditNote: CreditNoteDocument): Promise<Buffer> =>
    storedOrRendered(storedDocumentName('credit-note', creditNote._id), () =>
        resolveEInvoicingProvider().render(einvoicingDocumentOf(creditNote, 'credit-note'))
    );

/**
 * Renders one issued debit note's (or debit record's) PDF, printing which credit note it cancels.
 * @param debitNote - the debit note to render
 * @returns the rendered artefact's bytes
 */
export const renderDebitNotePdf = (debitNote: DebitNoteDocument): Promise<Buffer> =>
    storedOrRendered(storedDocumentName('debit-note', debitNote._id), () =>
        resolveEInvoicingProvider().render(einvoicingDocumentOf(debitNote, 'debit-note'))
    );
