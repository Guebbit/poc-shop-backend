/**
 * @module
 * Turning each series' atomic yearly counter into its printed number — `{year}-{sequence}`, the
 * same format as `orders/services/order-numbering.ts` (`formatYearlySequence`). Unlike order numbers, these series are
 * gap-free: the caller allocates inside the transaction that inserts the document, so a lost race
 * aborts and gives the number back (VAT Directive Art. 226(2); a credit note is an invoice in law,
 * Art. 219). Independent counters, so a credit note never borrows a number from the invoice
 * series it corrects; a debit note, an invoice's own kind of document, takes the invoice series.
 */

import type { ClientSession } from 'mongoose';
import { isDuplicateKey } from '@infrastructure/persistence/mongo-errors';
import { formatYearlySequence } from '@infrastructure/persistence/yearly-counter';
import { yearInZone } from '@domain-primitives/time';
import { invoicingRepository } from '../repository';
import type { CreditKind, DebitKind, InvoiceDocument } from '../model';
import { shopTimezone } from '@modules/shop';

/**
 * Allocates and formats the next invoice number for the shop-calendar year of `issuedAt`
 * (`NODE_SHOP_TIMEZONE`). Called once per order, from the `ORDER_STATUS_CHANGED` listener that
 * issues its invoice — never again for the same order, so a re-downloaded PDF always shows the
 * same number. The year comes from the very instant stored as `issuedAt`, so number and date
 * cannot disagree.
 * @param issuedAt - the instant the document will carry as its issue date
 * @param session - the transaction that inserts the invoice. Required: a number taken outside it
 *   is a legal gap if the insert then fails
 * @returns the formatted invoice number for a new invoice
 * @internal The step beneath the issuing path, which decides whether an invoice may be issued: a
 *   number taken outside that path is a legal gap; it never leaves the barrel.
 */
export const allocateInvoiceNumber = (issuedAt: Date, session: ClientSession): Promise<string> => {
    const year = yearInZone(issuedAt, shopTimezone());
    return invoicingRepository
        .incrementInvoiceNumberCounter(year, session)
        .then((sequence) => formatYearlySequence(year, sequence));
};

/**
 * Allocates and formats the next sale-record number for the shop-calendar year of `issuedAt` — its
 * own series: a sale record is no invoice, so it never borrows an invoice number.
 * @param issuedAt - the instant the record will carry as its date
 * @param session - the transaction that inserts the record. Required, for the same reason
 * @returns the formatted number for a new sale record
 * @internal The step beneath the issuing path; it never leaves the barrel.
 */
export const allocateSaleRecordNumber = (
    issuedAt: Date,
    session: ClientSession
): Promise<string> => {
    const year = yearInZone(issuedAt, shopTimezone());
    return invoicingRepository
        .incrementSaleRecordNumberCounter(year, session)
        .then((sequence) => formatYearlySequence(year, sequence));
};

/**
 * Allocates and formats the next credit-note number for the shop-calendar year of `issuedAt` —
 * its own series, independent from {@link allocateInvoiceNumber}'s.
 * @param issuedAt - the instant the document will carry as its issue date
 * @param session - the transaction that inserts the credit note. Required, for the same reason
 * @returns the formatted credit-note number for a new credit note
 * @internal The step beneath the issuing path, for the same reason as
 *   {@link allocateInvoiceNumber}; it never leaves the barrel.
 */
export const allocateCreditNoteNumber = (
    issuedAt: Date,
    session: ClientSession
): Promise<string> => {
    const year = yearInZone(issuedAt, shopTimezone());
    return invoicingRepository
        .incrementCreditNoteNumberCounter(year, session)
        .then((sequence) => formatYearlySequence(year, sequence));
};

/**
 * What a lost race reads back: the document the winner wrote. A second writer for one order (or
 * one refund) aborts on the unique index and gives its number back; this reads what the winner
 * issued instead, so the caller still gets a document. One home, since both issuing paths must
 * recover the same way.
 * @param find - reads the winner's document by the key both writers shared
 * @returns a `catch` handler that rethrows anything but a duplicate-key error
 * @throws {unknown} the original error when it is not a duplicate, or when no winner can be found
 */
export const readWinner =
    <TDocument>(find: () => Promise<TDocument | null>) =>
    (error: unknown): Promise<TDocument> => {
        if (!isDuplicateKey(error)) throw error;
        return find().then((existing) => {
            /**
             * Unreachable outside a corrupted unique index: the duplicate key error IS the
             * existing row's own guarantee that a read right behind it finds something.
             */
            if (!existing) throw error;
            return existing;
        });
    };

/**
 * The next return code of a sale record: its number and the next sequence of its counter, shared by
 * its credit records and its debit records (they live in two collections, which no unique index spans).
 *
 * @param invoice - the sale record
 * @param session - the transaction that inserts the record
 */
const nextReturnCode = (
    invoice: Pick<InvoiceDocument, '_id' | 'number'>,
    session: ClientSession
): Promise<string> =>
    invoicingRepository
        .nextReturnSequence(invoice._id, session)
        .then((sequence) => `${invoice.number}-${String(sequence)}`);

/**
 * The number of the credit-side document reversing `invoice`. A fiscal invoice's credit note draws
 * from the credit-note series; a sale record's credit record has no series of its own: its number is
 * the sale record's number and a sequence, the return code (`2026-14-1`).
 *
 * @param invoice - the invoice or sale record being reversed
 * @param issuedAt - the instant the credit document will carry as its date
 * @param session - the transaction that inserts the credit document
 * @internal The step beneath the issuing paths; it never leaves the barrel.
 */
export const allocateCreditSideNumber = (
    invoice: Pick<InvoiceDocument, '_id' | 'kind' | 'number'>,
    issuedAt: Date,
    session: ClientSession
): Promise<{ kind: CreditKind; number: string; returnCode?: string }> =>
    invoice.kind === 'invoice'
        ? allocateCreditNoteNumber(issuedAt, session).then((number) => ({
              kind: 'credit_note' as const,
              number
          }))
        : nextReturnCode(invoice, session).then((returnCode) => ({
              kind: 'credit_record' as const,
              number: returnCode,
              returnCode
          }));

/**
 * The number of the debit document cancelling a credit note of `invoice`. A debit note draws from
 * the invoice series, as a fiscal document that adds to the sale; a debit record takes the sale
 * record's next return code, beside its credit records.
 *
 * @param invoice - the invoice or sale record the reversed credit note belongs to
 * @param issuedAt - the instant the debit document will carry as its date
 * @param session - the transaction that inserts the debit document
 * @internal The step beneath the reversal; it never leaves the barrel.
 */
export const allocateDebitSideNumber = (
    invoice: Pick<InvoiceDocument, '_id' | 'kind' | 'number'>,
    issuedAt: Date,
    session: ClientSession
): Promise<{ kind: DebitKind; number: string; returnCode?: string }> =>
    invoice.kind === 'invoice'
        ? allocateInvoiceNumber(issuedAt, session).then((number) => ({
              kind: 'debit_note' as const,
              number
          }))
        : nextReturnCode(invoice, session).then((returnCode) => ({
              kind: 'debit_record' as const,
              number: returnCode,
              returnCode
          }));
