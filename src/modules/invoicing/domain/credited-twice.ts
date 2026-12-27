/**
 * @module
 * Whether a note by hand and a refund's note credit the same money, and whether the refunds returned
 * the whole payment. Pure; the reads are in `../services/credited-twice.ts` and
 * `../services/reversal-state.ts`.
 *
 * @see docs/modules/invoicing.md#credited-twice
 */

import { addMoney, NO_MONEY, toMinorUnits } from '@domain-primitives/money';

/** How the settled refunds compare with what the buyer paid. */
export type ReturnedInFull = 'no' | 'exactly' | 'above';

/** A product on a credit note, and the units it takes back. */
export interface CountedGoods {
    productId: string;
    title: string;
    units: number;
}

/** A credit note as the double-credit rules read it. */
export interface CountedNote {
    id: string;
    /** Issued by staff, with no refund behind it. */
    byHand: boolean;
    /** It stands on the order's current invoice, not on a replaced one. */
    onLiveInvoice: boolean;
    /** The refund names goods (`payment.refunded`), or staff credited returned goods. */
    namesGoods: boolean;
    /** On a refund's note, what the refund itself names: its note may hold money only. Empty when it names no goods. */
    goods: CountedGoods[];
}

/** A product credited more often than it came back. */
export interface OverCreditedProduct {
    productId: string;
    title: string;
    /** Units on notes by hand plus the units the refunds name. */
    credited: number;
    /** Units the returns show came back. */
    back: number;
}

/**
 * Compares the settled refunds with the first invoice, which is what the buyer paid.
 *
 * @param refunds - the settled refunds; a later entry for the same `refundId` wins, so the one being
 *   written stands after the stored list
 * @param paid - the first invoice's total and currency
 * @returns `no` below it, `exactly` at it, `above` past it
 */
export const returnedInFull = (
    refunds: readonly { refundId: string; amount: string }[],
    paid: { grandTotal: string; currency: string }
): ReturnedInFull => {
    const byRefund = new Map(refunds.map(({ refundId, amount }) => [refundId, amount]));
    const total = addMoney(
        NO_MONEY,
        ...[...byRefund.values()].map((amount) => toMinorUnits(amount, paid.currency))
    );
    const whole = toMinorUnits(paid.grandTotal, paid.currency);
    if (total < whole) return 'no';
    return total === whole ? 'exactly' : 'above';
};

/**
 * Products credited both by hand and by refunds, in more units than came back.
 *
 * @param notes - the notes that count, oldest first
 * @param unitsBack - units per product the returns show came back
 * @returns one entry per such product, in the order the notes first name it
 */
export const overCreditedProducts = (
    notes: readonly Pick<CountedNote, 'byHand' | 'goods'>[],
    unitsBack: ReadonlyMap<string, number>
): OverCreditedProduct[] => {
    const sums = new Map<string, { title: string; byHand: number; byRefund: number }>();
    for (const { byHand, goods } of notes)
        for (const { productId, title, units } of goods) {
            const sum = sums.get(productId) ?? { title, byHand: 0, byRefund: 0 };
            sums.set(productId, sum);
            sum[byHand ? 'byHand' : 'byRefund'] += units;
        }

    return [...sums].flatMap(([productId, { title, byHand, byRefund }]) => {
        const credited = byHand + byRefund;
        const back = unitsBack.get(productId) ?? 0;
        return byHand > 0 && byRefund > 0 && credited > back
            ? [{ productId, title, credited, back }]
            : [];
    });
};

/**
 * Whether the refund's note just written is part of a double credit. Two rules, both over the whole
 * order, so a later event never lists less:
 * 1. goods: a product credited by hand and by refunds in more units than came back;
 * 2. a refund that names no goods, after a note by hand on the current invoice.
 *
 * @param earlier - the order's other notes that count, oldest first
 * @param issued - the refund's note just written; it stands last
 * @param unitsBack - units per product the returns show came back
 * @returns the over-credited products and the ids of every note in either rule, oldest first, or
 *   `undefined` when `issued` is in neither
 */
export const creditedTwice = (
    earlier: readonly CountedNote[],
    issued: CountedNote,
    unitsBack: ReadonlyMap<string, number>
): { units: OverCreditedProduct[]; notes: string[] } | undefined => {
    const all = [...earlier, issued];
    const units = overCreditedProducts(all, unitsBack);
    const over = new Set(units.map(({ productId }) => productId));

    const part = new Set(
        all
            .filter(({ goods }) => goods.some(({ productId }) => over.has(productId)))
            .map((n) => n.id)
    );
    for (const [index, note] of all.entries()) {
        if (note.byHand || note.namesGoods) continue;
        const before = all.slice(0, index).filter((one) => one.byHand && one.onLiveInvoice);
        if (before.length === 0) continue;
        for (const { id } of [...before, note]) part.add(id);
    }

    return part.has(issued.id)
        ? { units, notes: all.filter(({ id }) => part.has(id)).map(({ id }) => id) }
        : undefined;
};
