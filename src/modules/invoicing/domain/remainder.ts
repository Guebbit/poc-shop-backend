/**
 * @module
 * What is still invoiced on an invoice that earlier credit notes already took part of — pure, so
 * the arithmetic is testable without a database. A correction cancels this and reissues it, so
 * the books never credit the same money twice.
 *
 * Per VAT row (category and rate), the invoice's gross minus every credit note's gross there is the
 * room. The reissue copies the products with units left, frozen, keeps the delivery the notes did
 * not take back, and adds ONE adjustment line per row that makes the row come out at its room
 * exactly: negative where a deduction or goodwill took more than the returned units were worth,
 * positive where a credited unit was worth less (BR-27: the price stays positive, the quantity
 * carries the sign).
 *
 * @see docs/modules/invoicing.md#correcting-the-buyer
 */

import {
    addMoney,
    NO_MONEY,
    scaleMoney,
    subtractMoney,
    toMinorUnits,
    type Money
} from '@domain-primitives/money';
import type { OrderVatCategory } from '@types';
import type { CreditableInvoice } from './credit-shares';
import {
    keyOfRow,
    lineOfRow,
    roomPerRow,
    sumPerRow,
    type DocumentParts,
    type FrozenLine,
    type GrossRow,
    type ShippingShare
} from './rows';

/** One adjustment line's effect, for the staff review of a reissue. */
export interface Adjustment {
    category: OrderVatCategory;
    rate: number;
    /** Signed gross: what the line nets. */
    amount: Money;
}

/** What a reissue is made of, and what the adjustment lines net. */
export interface Remainder extends DocumentParts {
    adjustments: Adjustment[];
}

/** A credit note, as the remainder reads it. */
export interface CreditedPart {
    taxSummary: readonly GrossRow[];
    shippingByRate: readonly GrossRow[];
    lines: readonly FrozenLine[];
}

/**
 * How many units of each product the credit notes already took back.
 *
 * @param notes - the credit notes issued against one invoice
 * @returns units by product id; a product no note returned is absent
 */
export const returnedUnitsOf = (
    notes: readonly Pick<CreditedPart, 'lines'>[]
): Map<string, number> => {
    const returned = new Map<string, number>();
    for (const line of notes.flatMap((note) => note.lines))
        if (line.productId !== undefined && line.returnedUnits !== undefined)
            returned.set(line.productId, (returned.get(line.productId) ?? 0) + line.returnedUnits);
    return returned;
};

/**
 * The parts of what an invoice still stands for, after credit notes.
 *
 * @param invoice - the invoice, as plain data
 * @param notes - every credit note already issued against it
 * @param title - the description an adjustment line carries, already in the invoice's language
 * @returns the lines and delivery to reissue, or `undefined` once nothing is left
 */
export const remainderParts = (
    invoice: CreditableInvoice,
    notes: readonly CreditedPart[],
    title: string
): Remainder | undefined => {
    const { currency } = invoice;
    const room = roomPerRow(
        invoice.taxSummary,
        notes.map((note) => note.taxSummary),
        currency
    );
    if (addMoney(NO_MONEY, ...room.values()) <= NO_MONEY) return undefined;

    const returnedUnits = returnedUnitsOf(notes);

    const goods = invoice.lines.flatMap((line): FrozenLine[] => {
        const left =
            line.quantity -
            (line.productId === undefined ? 0 : (returnedUnits.get(line.productId) ?? 0));
        return left > 0 ? [{ ...line, quantity: left }] : [];
    });

    const shippingTaken = sumPerRow(
        notes.map((note) => note.shippingByRate),
        currency
    );
    const shipping = invoice.shippingByRate.flatMap((row): ShippingShare[] => {
        const key = keyOfRow(row.category, row.rate);
        const left = subtractMoney(
            toMinorUnits(row.grossAmount, currency),
            shippingTaken.get(key) ?? NO_MONEY
        );
        return left > NO_MONEY ? [{ category: row.category, rate: row.rate, gross: left }] : [];
    });

    const adjustments: Adjustment[] = [];
    const adjustmentLines = invoice.taxSummary.flatMap((row): FrozenLine[] => {
        const key = keyOfRow(row.category, row.rate);
        const goodsValue = addMoney(
            NO_MONEY,
            ...goods
                .filter((line) => keyOfRow(line.vatCategory, line.taxRate) === key)
                .map((line) => scaleMoney(toMinorUnits(line.unitPrice, currency), line.quantity))
        );
        const shippingValue = addMoney(
            NO_MONEY,
            ...shipping
                .filter((share) => keyOfRow(share.category, share.rate) === key)
                .map((share) => share.gross)
        );
        const amount = subtractMoney(
            subtractMoney(room.get(key) ?? NO_MONEY, goodsValue),
            shippingValue
        );
        if (amount === NO_MONEY) return [];
        adjustments.push({ category: row.category, rate: row.rate, amount });
        return [lineOfRow(invoice.lines, row, amount, title, currency)];
    });

    return { lines: [...goods, ...adjustmentLines], shipping, adjustments };
};
