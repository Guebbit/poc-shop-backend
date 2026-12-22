/**
 * @module
 * The VAT rows of an issued document and what is left of them — pure, so the arithmetic is testable
 * without a database. A document's rows are one per (category, rate); a credit note or a reissue
 * works row by row, never per rate alone, because a 0 % exempt line and a 0 % zero-rated one are
 * different rows of the same invoice.
 */

import type { OrderVatCategory } from '@types';
import {
    addMoney,
    NO_MONEY,
    subtractMoney,
    toDecimalString,
    toMinorUnits,
    type Money
} from '@domain-primitives/money';

/** One VAT row of a document, as the credit arithmetic reads it. */
export interface GrossRow {
    category: OrderVatCategory;
    rate: number;
    grossAmount: string;
}

/**
 * One line of a frozen document: what a credit or a reissue copies. Structural, so the domain does
 * not import the stored document's type.
 */
export interface FrozenLine {
    productId?: string | undefined;
    title: string;
    /** Negative on an adjustment line that takes money off (BR-27: the price stays positive). */
    quantity: number;
    /** Gross (VAT-inclusive) unit price. */
    unitPrice: string;
    taxRate: number;
    vatCategory?: OrderVatCategory | undefined;
    vatExemptionReason?: string | undefined;
    vatexCode?: string | undefined;
    exemptionText?: string | undefined;
    naturaCode?: string | undefined;
    legalReference?: string | undefined;
    requiresShipping?: boolean | undefined;
    /** Units of the product this goods credit line took back; absent elsewhere. */
    returnedUnits?: number | undefined;
}

/** Delivery's gross at one row, kept apart from the goods lines. */
export interface ShippingShare {
    category: OrderVatCategory;
    rate: number;
    gross: Money;
}

/** What a credit-side document is made of before its VAT is extracted: lines and delivery. */
export interface DocumentParts {
    lines: FrozenLine[];
    shipping: ShippingShare[];
}

/**
 * A row's identity: its category and its rate. The spelling `orders/domain/tax.ts#rowKey` uses; two
 * copies because a domain folder may not reach a sibling module, held equal by the credit tests.
 *
 * @param category - the VAT category, absent meaning `S`
 * @param rate - the decimal rate
 */
export const keyOfRow = (category: OrderVatCategory | undefined, rate: number): string =>
    `${category ?? 'S'}:${String(rate)}`;

/**
 * What each row of an invoice still stands for: its gross minus every credit document's gross at
 * that row. The room a new credit note must stay inside.
 *
 * @param invoiceSummary - the invoice's `taxSummary`
 * @param creditSummaries - the `taxSummary` of every credit document already issued against it
 * @param currency - the invoice's currency
 * @returns the room per row key, in the invoice's row order
 */
export const roomPerRow = (
    invoiceSummary: readonly GrossRow[],
    creditSummaries: readonly (readonly GrossRow[])[],
    currency: string
): Map<string, Money> =>
    new Map(
        invoiceSummary.map((row) => {
            const key = keyOfRow(row.category, row.rate);
            const credited = addMoney(
                NO_MONEY,
                ...creditSummaries.flatMap((summary) =>
                    summary
                        .filter((candidate) => keyOfRow(candidate.category, candidate.rate) === key)
                        .map((candidate) => toMinorUnits(candidate.grossAmount, currency))
                )
            );
            return [key, subtractMoney(toMinorUnits(row.grossAmount, currency), credited)];
        })
    );

/**
 * The gross of each row in a list, summed per row key.
 *
 * @param rows - rows that may repeat a key (each credit note's shipping slice, say)
 * @param currency - decides how many places a decimal amount has
 */
export const sumPerRow = (
    rows: readonly (readonly GrossRow[])[],
    currency: string
): Map<string, Money> => {
    const sums = new Map<string, Money>();
    for (const row of rows.flat()) {
        const key = keyOfRow(row.category, row.rate);
        sums.set(key, addMoney(sums.get(key) ?? NO_MONEY, toMinorUnits(row.grossAmount, currency)));
    }
    return sums;
};

/**
 * A one-unit (or signed one-unit) line standing for a row's share: the first invoice line of the
 * row lends its category and, for an exempt row, its reason, Natura code and legal reference; with
 * no such line the row alone names category and rate.
 *
 * @param lines - the invoice's lines
 * @param row - the row the share is at
 * @param share - the gross amount of the share; negative is a line of quantity -1 at a positive price (BR-27)
 * @param title - the line's description
 * @param currency - the invoice's currency
 */
export const lineOfRow = (
    lines: readonly FrozenLine[],
    row: { category: OrderVatCategory; rate: number },
    share: Money,
    title: string,
    currency: string
): FrozenLine => {
    const key = keyOfRow(row.category, row.rate);
    const lent = lines.find((line) => keyOfRow(line.vatCategory, line.taxRate) === key);
    return {
        title,
        quantity: share < NO_MONEY ? -1 : 1,
        unitPrice: toDecimalString(
            share < NO_MONEY ? subtractMoney(NO_MONEY, share) : share,
            currency
        ),
        taxRate: row.rate,
        vatCategory: row.category,
        ...(lent?.vatExemptionReason === undefined
            ? {}
            : { vatExemptionReason: lent.vatExemptionReason }),
        ...(lent?.vatexCode === undefined ? {} : { vatexCode: lent.vatexCode }),
        ...(lent?.exemptionText === undefined ? {} : { exemptionText: lent.exemptionText }),
        ...(lent?.naturaCode === undefined ? {} : { naturaCode: lent.naturaCode }),
        ...(lent?.legalReference === undefined ? {} : { legalReference: lent.legalReference })
    };
};
