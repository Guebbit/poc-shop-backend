/**
 * @module
 * Money per bucket for the stats: what was invoiced and what was credited, summed per currency.
 * A debit note adds to what was invoiced: it cancels a credit note, as the AdE register reads it.
 * Invoices, credit notes and debit notes are the frozen, dated rows (`issuedAt`), which is why every money
 * figure comes from here and not from orders or payments: an order stores no total, and a refund
 * holds one gross amount with no VAT or shipping split.
 *
 * Dates: a document counts on the day it was issued, in the shop's zone. An invoice follows its
 * payment by seconds, a credit note its refund's settlement.
 */

import {
    addMoney,
    NO_MONEY,
    subtractMoney,
    toDecimalString,
    toMinorUnits,
    type Money
} from '@domain-primitives/money';
import { startOfDayInZone } from '@domain-primitives/time';
import { shopCurrency, shopTimezone } from '@modules/shop';
import { type ReportWindow } from '@infrastructure/persistence/report';
import { remainderOf } from './figures';
import { invoicingRepository, type DocumentBucketRow } from '../repository';

/** What one kind of document adds up to in one bucket, in minor units. */
export interface DocumentTotals {
    documents: number;
    /** Lines net of VAT, shipping excluded. */
    goodsNet: Money;
    /** Shipping net of VAT. */
    shippingNet: Money;
    /** VAT, goods and shipping together. */
    tax: Money;
    /** What was actually paid or paid back: VAT and shipping included. */
    gross: Money;
}

/** One bucket of one currency, invoices beside the credit notes issued in it. */
export interface MoneyBucket {
    currency: string;
    bucket: Date;
    invoiced: DocumentTotals;
    credited: DocumentTotals;
}

/** No document at all. */
const NONE: DocumentTotals = {
    documents: 0,
    goodsNet: NO_MONEY,
    shippingNet: NO_MONEY,
    tax: NO_MONEY,
    gross: NO_MONEY
};

/**
 * A repository row as minor units.
 * @param row - the summed decimals
 */
const totalsOf = (row: DocumentBucketRow): DocumentTotals => ({
    documents: row.documents,
    goodsNet: toMinorUnits(row.goodsNet, row.currency),
    shippingNet: toMinorUnits(row.shippingNet, row.currency),
    tax: toMinorUnits(row.tax, row.currency),
    gross: toMinorUnits(row.gross, row.currency)
});

/**
 * Two sums of documents, added.
 * @param first - one sum
 * @param second - the other
 */
const addTotals = (first: DocumentTotals, second: DocumentTotals): DocumentTotals => ({
    documents: first.documents + second.documents,
    goodsNet: addMoney(first.goodsNet, second.goodsNet),
    shippingNet: addMoney(first.shippingNet, second.shippingNet),
    tax: addMoney(first.tax, second.tax),
    gross: addMoney(first.gross, second.gross)
});

/**
 * Invoices, debit notes and credit notes issued in a window, per currency and bucket.
 * @param window - the half-open window and the bucket size
 */
export const moneyBuckets = (window: ReportWindow): Promise<MoneyBucket[]> =>
    Promise.all([
        invoicingRepository.sumInvoices(window),
        invoicingRepository.sumDebitNotes(window),
        invoicingRepository.sumCreditNotes(window)
    ]).then(([invoices, debitNotes, creditNotes]) => {
        const merged = new Map<string, MoneyBucket>();
        const cellOf = (row: DocumentBucketRow): MoneyBucket => {
            const key = `${row.currency}|${row.bucket.toISOString()}`;
            const cell = merged.get(key) ?? {
                currency: row.currency,
                bucket: row.bucket,
                invoiced: NONE,
                credited: NONE
            };
            merged.set(key, cell);
            return cell;
        };
        for (const row of invoices) cellOf(row).invoiced = totalsOf(row);
        for (const row of debitNotes) {
            const cell = cellOf(row);
            cell.invoiced = addTotals(cell.invoiced, totalsOf(row));
        }
        for (const row of creditNotes) cellOf(row).credited = totalsOf(row);
        return [...merged.values()];
    });

/** One quarter's frozen stamps: what SdI accepted, and every other one. */
export interface StampQuarter {
    quarter: number;
    viaSdi: string;
    frozenNotSent: string;
}

/**
 * The year's stamp duty by calendar quarter of the shop's zone, invoices plus credit notes plus debit
 * notes: each carries a stamp of its own, owed too. "Via
 * SdI" is the stamps of documents the network accepted: what the tax agency asks the shop to pay.
 * Every other frozen stamp (unsent, pending or rejected documents) is "frozen, not sent".
 *
 * @param year - the shop-local calendar year
 * @returns the currency and the four quarters, in order
 */
export const stampDutyByQuarter = (
    year: number
): Promise<{ currency: string; quarters: StampQuarter[] }> => {
    const timezone = shopTimezone();
    const currency = shopCurrency();
    const window = {
        from: startOfDayInZone(`${String(year)}-01-01`, timezone),
        to: startOfDayInZone(`${String(year + 1)}-01-01`, timezone)
    };
    return Promise.all([
        invoicingRepository.sumInvoiceStamps(window, timezone),
        invoicingRepository.sumCreditNoteStamps(window, timezone),
        invoicingRepository.sumDebitNoteStamps(window, timezone)
    ]).then(([invoices, credits, debits]) => {
        const sumOf = (
            rows: readonly { quarter: number; accepted: unknown; other: unknown }[],
            quarter: number,
            side: 'accepted' | 'other'
        ): Money =>
            addMoney(
                NO_MONEY,
                ...rows
                    .filter((row) => row.quarter === quarter)
                    .map((row) => toMinorUnits(row[side], currency))
            );
        return {
            currency,
            quarters: [1, 2, 3, 4].map((quarter) => ({
                quarter,
                viaSdi: toDecimalString(
                    addMoney(
                        sumOf(invoices, quarter, 'accepted'),
                        sumOf(credits, quarter, 'accepted'),
                        sumOf(debits, quarter, 'accepted')
                    ),
                    currency
                ),
                frozenNotSent: toDecimalString(
                    addMoney(
                        sumOf(invoices, quarter, 'other'),
                        sumOf(credits, quarter, 'other'),
                        sumOf(debits, quarter, 'other')
                    ),
                    currency
                )
            }))
        };
    });
};

/**
 * Whether anything is left to credit on the order's live invoice: what an operator's cancel with
 * no refund asks staff to look at.
 *
 * @param orderId - the order whose live invoice is looked at
 */
export const hasCreditLeft = (orderId: string): Promise<boolean> =>
    invoicingRepository
        .findInvoiceByOrderId(orderId)
        .then((invoice) =>
            invoice
                ? invoicingRepository
                      .findCreditNotesByInvoiceId(invoice._id)
                      .then((notes) => remainderOf(invoice, notes) !== undefined)
                : false
        );

/**
 * What credit documents took back per order and product in a window: the units and the net, for the
 * product and category tables. What a debit note put back is a row with both below zero, dated by
 * the debit note.
 *
 * @param window - the half-open window
 */
export const creditedLines = (window: { from: Date; to: Date }) =>
    Promise.all([
        invoicingRepository.sumCreditedLines(window),
        invoicingRepository.sumDebitedLines(window)
    ]).then(([credited, debited]) => [
        ...credited.map((row) => ({ ...row, net: toMinorUnits(row.net, row.currency) })),
        ...debited.map((row) => ({
            ...row,
            units: -row.units,
            net: subtractMoney(NO_MONEY, toMinorUnits(row.net, row.currency))
        }))
    ]);

/**
 * The units credit documents took back per currency and bucket, less what debit notes put back: the
 * sales figures' "refunded units", below zero where a reversal outweighs. One row per currency and
 * bucket.
 *
 * @param window - the half-open window and the bucket size
 * @param productId - narrow to one product, for its series
 */
export const creditedUnits = (window: ReportWindow, productId?: string) =>
    Promise.all([
        invoicingRepository.sumCreditedUnits(window, productId),
        invoicingRepository.sumDebitedUnits(window, productId)
    ]).then(([credited, debited]) => {
        const merged = new Map<string, (typeof credited)[number]>();
        for (const row of [...credited, ...debited.map((one) => ({ ...one, units: -one.units }))]) {
            const key = `${row.currency}|${row.bucket.toISOString()}`;
            merged.set(key, { ...row, units: (merged.get(key)?.units ?? 0) + row.units });
        }
        return [...merged.values()];
    });
