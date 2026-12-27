/**
 * @module
 * What staff issue again by hand once a note is reversed, and why they ask the accountant first.
 * Goods credited by hand that no refund pays for stay credited: staff issue again those of this
 * note, plus the refunds' money that is on no note. Pure; the reads are in
 * `../services/reversal-state.ts`.
 *
 * @see docs/modules/invoicing.md#what-to-issue-again
 */

import {
    addMoney,
    NO_MONEY,
    scaleMoney,
    subtractMoney,
    toMinorUnits,
    type Money
} from '@domain-primitives/money';
import type { RefundedGoods } from './credit-shares';
import { returnedUnitsOf } from './remainder';
import { keyOfRow, type FrozenLine, type GrossRow } from './rows';

/** Why staff must ask the accountant before they reverse. */
export type AccountantReason = 'moved_rate' | 'several_rates' | 'bank_kept' | 'other_notes';

/** An unreversed credit note of the order, as this rule reads it. */
export interface ReissueNote {
    id: string;
    reason: string;
    refundId?: string | undefined;
    onLiveInvoice: boolean;
    grandTotal: string;
    lines: readonly FrozenLine[];
}

/** The order, as this rule reads it. */
export interface ReissueFacts {
    currency: string;
    /** The first invoice: what was sold, at what price. */
    first: { taxSummary: readonly GrossRow[]; lines: readonly FrozenLine[] };
    live: { taxSummary: readonly GrossRow[]; lines: readonly FrozenLine[] };
    /** Every unreversed note, on any invoice. */
    notes: readonly ReissueNote[];
    /** The settled refunds, oldest first. */
    refunds: readonly { refundId: string; amount: string; goods?: RefundedGoods | undefined }[];
    /** Units per product recorded as back: returned, or cancelled before shipping. */
    unitsBack: ReadonlyMap<string, number>;
    /** A lost dispute left money with the bank, which no amount below counts. */
    bankKept: boolean;
}

/** What the window tells staff before they reverse. */
export interface Reissue {
    /** Goods to issue again by hand, one entry per product. */
    goods: { title: string; quantity: number }[];
    /** To issue again as goodwill, on top of the goods. */
    amount: Money;
    accountantFirst: AccountantReason[];
}

/** Units per product. */
type Units = Map<string, number>;

/**
 * Units per product, summed over every entry that names it.
 * @param entries - product and units, a product possibly more than once
 */
const unitsPerProduct = (entries: readonly { productId: string; quantity: number }[]): Units => {
    const sums: Units = new Map();
    for (const { productId, quantity } of entries)
        sums.set(productId, (sums.get(productId) ?? 0) + quantity);
    return sums;
};

/**
 * The units the refunds name.
 * @param refunds - settled refunds; one that names no goods adds nothing
 */
const unitsRefunded = (refunds: ReissueFacts['refunds']): Units =>
    unitsPerProduct(refunds.flatMap(({ goods }) => goods?.lines ?? []));

/**
 * The goods to issue again, and what of the refunds' money is then still on no note. In order:
 *
 * - unpaid units: those by hand, on this note or another, that no settled refund pays for;
 * - due: the refunds, plus those units where no refund without goods covers them, less the other notes;
 * - this note's unpaid units, as far as the order has units left;
 * - the goods of each refund with no note, oldest first, whole or not at all.
 *
 * @param note - the note about to be reversed
 * @param facts - the order
 */
const goodsToIssue = (note: ReissueNote, facts: ReissueFacts): { listed: Units; due: Money } => {
    const { currency, first, notes, refunds, unitsBack } = facts;
    const minor = (amount: string) => toMinorUnits(amount, currency);
    // A product a correction dropped is off the live invoice: the first one still has its price.
    const sold = unitsPerProduct(
        first.lines.flatMap(({ productId, quantity }) =>
            productId === undefined ? [] : [{ productId, quantity }]
        )
    );
    const valueOf = (units: Units): Money =>
        addMoney(
            NO_MONEY,
            ...[...units].map(([productId, quantity]) => {
                const line = first.lines.find((one) => one.productId === productId);
                return scaleMoney(minor(line?.unitPrice ?? '0'), quantity);
            })
        );

    const others = notes.filter((other) => other.id !== note.id && other.reason !== 'correction');
    const otherByHand = others.filter((other) => other.refundId === undefined);
    const byHandElsewhere = returnedUnitsOf(otherByHand);
    const refunded = unitsRefunded(refunds);

    const unpaid: Units = new Map(
        [...returnedUnitsOf([note, ...otherByHand])].map(([productId, units]) => {
            const paid = refunded.get(productId);
            return [
                productId,
                paid === undefined ? units : Math.min(units, (unitsBack.get(productId) ?? 0) - paid)
            ];
        })
    );
    const nameless = addMoney(
        NO_MONEY,
        ...refunds.filter(({ goods }) => !goods).map(({ amount }) => minor(amount))
    );
    // One of its two arguments, so still Money.
    const uncovered = Math.max(subtractMoney(valueOf(unpaid), nameless), NO_MONEY) as Money;
    let due = subtractMoney(
        addMoney(NO_MONEY, ...refunds.map(({ amount }) => minor(amount)), uncovered),
        addMoney(NO_MONEY, ...others.map(({ grandTotal }) => minor(grandTotal)))
    );

    // Every unit on the other notes, on any invoice, a bounced refund's note included.
    const taken = returnedUnitsOf(others);
    const listed: Units = new Map();
    const left = (productId: string) =>
        (sold.get(productId) ?? 0) - (taken.get(productId) ?? 0) - (listed.get(productId) ?? 0);
    for (const [productId, units] of unpaid) {
        const quantity = Math.min(units - (byHandElsewhere.get(productId) ?? 0), left(productId));
        if (quantity > 0) listed.set(productId, quantity);
    }
    due = subtractMoney(due, valueOf(listed));

    const noted = new Set(notes.map(({ refundId }) => refundId));
    const credited = unitsRefunded(refunds.filter(({ refundId }) => noted.has(refundId)));
    // Came back, and on no note or list yet.
    const uncredited = (productId: string) =>
        (unitsBack.get(productId) ?? 0) -
        (byHandElsewhere.get(productId) ?? 0) -
        (credited.get(productId) ?? 0) -
        (listed.get(productId) ?? 0);
    for (const { refundId, amount, goods } of refunds) {
        if (!goods || noted.has(refundId)) continue;
        const units = unitsPerProduct(goods.lines);
        const value = valueOf(units);
        // Another amount is not the same money: a deduction or a delivery is inside it.
        if (value !== minor(amount) || value > due) continue;
        const fits = [...units].every(
            ([productId, quantity]) => quantity <= Math.min(uncredited(productId), left(productId))
        );
        if (!fits) continue;
        for (const [productId, quantity] of units)
            listed.set(productId, (listed.get(productId) ?? 0) + quantity);
        due = subtractMoney(due, value);
    }
    return { listed, due };
};

/**
 * Whether a refund of goods left money on another VAT rate than its goods were sold at.
 * @param facts - the order
 */
const hasMovedRate = ({ first, live, notes, refunds }: ReissueFacts): boolean => {
    const rates = new Set(
        [...first.taxSummary, ...live.taxSummary].map((row) => keyOfRow(row.category, row.rate))
    );
    if (rates.size < 2) return false;

    const sold = new Set(live.lines.map(({ productId }) => productId));
    return refunds.some(({ refundId, goods }) => {
        if (!goods) return false;
        const written = notes.find((note) => note.onLiveInvoice && note.refundId === refundId);
        return (
            written !== undefined &&
            (written.lines.some((line) => line.productId === undefined) ||
                goods.lines.some(({ productId }) => !sold.has(productId)))
        );
    });
};

/**
 * What to issue again after reversing one note, and why to ask the accountant first.
 *
 * @param note - the note about to be reversed: one of `facts.notes`, on the live invoice
 * @param facts - the order
 * @returns empty goods and a zero amount when the reversal leaves nothing to issue again
 */
export const reissueAfter = (note: ReissueNote, facts: ReissueFacts): Reissue => {
    const { first, live, notes, refunds, bankKept } = facts;
    const { listed, due } = goodsToIssue(note, facts);
    // One of its two arguments, so still Money.
    const amount = Math.max(due, NO_MONEY) as Money;

    // Another note by hand, on any invoice: a correction reissues without what that note took.
    const otherByHand = notes.some(
        (other) =>
            other.id !== note.id && other.refundId === undefined && other.reason !== 'correction'
    );
    const reasons: Record<AccountantReason, boolean> = {
        moved_rate: hasMovedRate(facts),
        several_rates: amount > NO_MONEY && live.taxSummary.length >= 2,
        bank_kept: bankKept,
        other_notes: amount === NO_MONEY && refunds.length > 0 && otherByHand
    };
    return {
        goods: [...listed].flatMap(([productId, quantity]) => {
            const line = first.lines.find((one) => one.productId === productId);
            return line ? [{ title: line.title, quantity }] : [];
        }),
        amount,
        accountantFirst: (
            ['moved_rate', 'several_rates', 'bank_kept', 'other_notes'] as const
        ).filter((reason) => reasons[reason])
    };
};
