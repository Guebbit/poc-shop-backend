/**
 * @module
 * The lines of a credit note that reverses only PART of an invoice — pure, so the arithmetic is
 * testable without a database, a model or the tax function.
 *
 * A credit note stays inside what the invoice has left per VAT row (category and rate), the room
 * (`./rows.ts#roomPerRow`). What each row weighs depends on what the refund pays back:
 *
 * Goods:    a refund for specific goods (a return) is one credit line per returned product, copied
 *           from its invoice line, at the row it was sold in, plus the delivery it refunds split
 *           the way the invoice split it, kept apart (VAT Directive Art. 90: the taxable amount of
 *           the goods that came back is reduced, at the rate they were sold at). A refund below the
 *           goods' value (a deduction) spreads the shortfall by value. Over a row's room, the rest
 *           moves to the rows with room, as a line labelled with the product that was cut; what no
 *           row can take is `uncovered`. A product whose whole amount moved keeps its line, with
 *           its units, at zero.
 * Goodwill: a refund tied to no goods weighs every row by what it has left (the pro-rata rule for
 *           a price reduction across a mixed-rate invoice). Over a row's room, the rest moves to the
 *           rows with room left.
 *
 * @see docs/modules/invoicing.md#issuing-a-document
 */

import {
    addMoney,
    apportion,
    minMoney,
    NO_MONEY,
    scaleMoney,
    subtractMoney,
    toDecimalString,
    toMinorUnits,
    type Money
} from '@domain-primitives/money';
import {
    keyOfRow,
    lineOfRow,
    type DocumentParts,
    type FrozenLine,
    type GrossRow,
    type ShippingShare
} from './rows';

/** The part of an invoice the split reads, as plain data — the invoice document is not this layer's. */
export interface CreditableInvoice {
    currency: string;
    /** The invoice's lines; `productId` is how returned goods find the row they were sold in. */
    lines: readonly FrozenLine[];
    /** Delivery's own slice of the summary, per row. */
    shippingByRate: readonly GrossRow[];
    /** One row per (category, rate) the invoice charged. */
    taxSummary: readonly GrossRow[];
}

/** The goods and delivery a refund pays back — `PAYMENT_REFUNDED`'s `goods`. */
export interface RefundedGoods {
    lines: readonly { productId: string; quantity: number }[];
    /** The delivery cost inside the refund, a decimal. */
    shipping: string;
}

/** What a credit note's split came to. */
export interface CreditSplit extends DocumentParts {
    /** What the refund asked for that no row had room for; nothing when the note covers it all. */
    uncovered: Money;
}

/**
 * Cap each row's share to its room, then hand what was cut to the rows that still have room,
 * pro-rata by that room, until nothing is left to place or no room is.
 *
 * @param shares - each row's share, in row order
 * @param room - each row's room, in row order
 * @returns the capped shares and what no row could take
 */
const capAndSpill = (
    shares: readonly Money[],
    room: readonly Money[]
): { shares: Money[]; spilled: Money } => {
    const placed = shares.map((share, index) => minMoney(share, room[index]));
    let spill = subtractMoney(addMoney(NO_MONEY, ...shares), addMoney(NO_MONEY, ...placed));
    // Each pass places at least a minor unit or finds no room, so this ends.
    while (spill > NO_MONEY) {
        const free = room.map((left, index) => subtractMoney(left, placed[index]));
        if (addMoney(NO_MONEY, ...free) === NO_MONEY) break;
        const extra = apportion(spill, free);
        for (const [index, amount] of extra.entries()) {
            const taken = minMoney(amount, free[index]);
            placed[index] = addMoney(placed[index], taken);
            spill = subtractMoney(spill, taken);
        }
    }
    return { shares: placed, spilled: spill };
};

/**
 * The note for a refund tied to no goods, or to goods the invoice does not hold: the amount weighed
 * by what each row has left after earlier notes, capped at each row's room, the rest moved to rows
 * with room.
 */
const goodwillSplit = (
    invoice: CreditableInvoice,
    amount: Money,
    title: string,
    room: ReadonlyMap<string, Money>
): CreditSplit => {
    const { currency, taxSummary } = invoice;
    const rooms = taxSummary.map((row) => room.get(keyOfRow(row.category, row.rate)) ?? NO_MONEY);
    const asked = apportion(amount, rooms);
    const { shares, spilled } = capAndSpill(asked, rooms);
    // Every room used up: there is nothing to weigh by, so the whole amount is left uncovered.
    const unweighed = subtractMoney(amount, addMoney(...asked));
    return {
        lines: taxSummary.flatMap((row, index) =>
            shares[index] > NO_MONEY
                ? [lineOfRow(invoice.lines, row, shares[index], title, currency)]
                : []
        ),
        shipping: [],
        uncovered: addMoney(spilled, unweighed)
    };
};

/**
 * The note for a refund that pays back specific goods: one line per returned product at its sold
 * row, plus the delivery it refunds kept apart per row, all inside each row's room.
 */
const goodsSplit = (
    invoice: CreditableInvoice,
    amount: Money,
    room: ReadonlyMap<string, Money>,
    goods: RefundedGoods
): CreditSplit | undefined => {
    const { currency } = invoice;
    const returned = goods.lines.flatMap((returnedLine) => {
        const line = invoice.lines.find(
            (candidate) => candidate.productId === returnedLine.productId
        );
        return line
            ? [
                  {
                      line,
                      units: returnedLine.quantity,
                      key: keyOfRow(line.vatCategory, line.taxRate),
                      value: scaleMoney(
                          toMinorUnits(line.unitPrice, currency),
                          returnedLine.quantity
                      )
                  }
              ]
            : [];
    });
    // Goods that match no line of the invoice have no row to go to: the caller falls back to goodwill.
    if (returned.length === 0) return undefined;

    const shippingRows = invoice.shippingByRate;
    const shippingShares = apportion(
        toMinorUnits(goods.shipping, currency),
        shippingRows.map((row) => toMinorUnits(row.grossAmount, currency))
    );
    // The refund may be less than its goods are worth (a deduction): it is spread by value.
    const parts = [...returned.map((item) => item.value), ...shippingShares];
    const total = addMoney(NO_MONEY, ...parts);
    const spread = total === amount ? parts : apportion(amount, parts);
    const goodsShare = returned.map((_item, index) => spread[index]);
    const shippingShare = shippingRows.map((_row, index) => spread[returned.length + index]);

    // Per row: goods and delivery together may not pass the room; over it, both are scaled down.
    const keys = new Set([
        ...returned.map((item) => item.key),
        ...shippingRows.map((row) => keyOfRow(row.category, row.rate))
    ]);
    let cut: Money = NO_MONEY;
    let cutTitle: string | undefined;
    const placedByKey = new Map<string, Money>();
    const capGoods = new Map<number, Money>();
    const capShipping = new Map<string, Money>();
    for (const key of keys) {
        const goodsIndexes = returned.flatMap((item, index) => (item.key === key ? [index] : []));
        const shippingIndex = shippingRows.findIndex(
            (row) => keyOfRow(row.category, row.rate) === key
        );
        const goodsSum = addMoney(NO_MONEY, ...goodsIndexes.map((index) => goodsShare[index]));
        const shippingSum = shippingIndex === -1 ? NO_MONEY : shippingShare[shippingIndex];
        const left = room.get(key) ?? NO_MONEY;
        const asked = addMoney(goodsSum, shippingSum);
        const [goodsKept, shippingKept] =
            asked <= left ? [goodsSum, shippingSum] : apportion(left, [goodsSum, shippingSum]);
        const kept = addMoney(goodsKept, shippingKept);
        placedByKey.set(key, kept);
        if (asked > kept) {
            cut = addMoney(cut, subtractMoney(asked, kept));
            cutTitle ??= returned[goodsIndexes[0] ?? 0].line.title;
        }
        const perLine = apportion(
            goodsKept,
            goodsIndexes.map((index) => goodsShare[index])
        );
        for (const [position, index] of goodsIndexes.entries())
            capGoods.set(index, perLine[position]);
        if (shippingKept > NO_MONEY) capShipping.set(key, shippingKept);
    }

    // What a row could not take goes to the rows with room, labelled as the product that was cut.
    const rows = invoice.taxSummary.map((row) => keyOfRow(row.category, row.rate));
    const free = rows.map((key) =>
        subtractMoney(room.get(key) ?? NO_MONEY, placedByKey.get(key) ?? NO_MONEY)
    );
    const moved =
        cut > NO_MONEY && addMoney(NO_MONEY, ...free) > NO_MONEY
            ? capAndSpill(apportion(cut, free), free)
            : { shares: free.map(() => NO_MONEY), spilled: cut };
    const spillLines = invoice.taxSummary.flatMap((row, index): FrozenLine[] =>
        moved.shares[index] > NO_MONEY
            ? [lineOfRow(invoice.lines, row, moved.shares[index], cutTitle ?? '', currency)]
            : []
    );
    const uncovered = moved.spilled;

    return {
        lines: [
            ...returned.flatMap((item, index): FrozenLine[] => {
                const share = capGoods.get(index) ?? NO_MONEY;
                const whole = share === item.value;
                return [
                    {
                        ...item.line,
                        // Full value keeps the invoice's own quantity and unit price; a shortfall is
                        // one line; nothing left of it keeps the units, at zero.
                        quantity: whole || share === NO_MONEY ? item.units : 1,
                        unitPrice: whole ? item.line.unitPrice : toDecimalString(share, currency),
                        returnedUnits: item.units
                    }
                ];
            }),
            ...spillLines
        ],
        shipping: shippingRows.flatMap((row): ShippingShare[] => {
            const gross = capShipping.get(keyOfRow(row.category, row.rate));
            return gross === undefined ? [] : [{ category: row.category, rate: row.rate, gross }];
        }),
        uncovered
    };
};

/**
 * Split a refunded amount over an invoice's rows, inside what each has left.
 *
 * @param invoice - the invoice being partly reversed
 * @param amount - the refunded gross amount, a decimal in the invoice's currency
 * @param title - the description a goodwill line carries, already in the invoice's language
 * @param room - what each row still stands for (`roomPerRow`)
 * @param goods - what the refund pays back, when it pays for specific goods; absent for goodwill
 * @returns the note's lines, its delivery and what no row had room for
 */
export const creditShares = (
    invoice: CreditableInvoice,
    amount: string,
    title: string,
    room: ReadonlyMap<string, Money>,
    goods?: RefundedGoods
): CreditSplit => {
    const asked = toMinorUnits(amount, invoice.currency);
    return (
        (goods ? goodsSplit(invoice, asked, room, goods) : undefined) ??
        goodwillSplit(invoice, asked, title, room)
    );
};
