/**
 * @module
 * `reversalRefusalOf` — which notes staff may reverse: goodwill, or goods credited twice, while the
 * whole payment is not back and no refund's note is still on its way. Pure data in, a refusal out;
 * `../integration/reverse-credit-note.test.ts` covers it through the route.
 */
import { overCreditedProducts, reversalRefusalOf } from '../../domain';

/** A product id: the one the counts are about. */
const BOOK = '64b64c4f4f4f4f4f4f4f4f01';

/** An order where nothing stands in the way. */
const clear = {
    overCredited: new Set<string>(),
    wholeBack: false,
    hasDebitNote: false,
    refundWithoutNote: false,
    creditLeft: true
};

/** A goodwill note by hand on the live invoice. */
const goodwill = { reason: 'goodwill', onLiveInvoice: true, lines: [{}] };

/** A goods note by hand on the live invoice, naming the book. */
const goods = { reason: 'return', onLiveInvoice: true, lines: [{ productId: BOOK }] };

/**
 * The books credited by hand and by a refund, against what the returns recorded as back.
 *
 * @returns the refusal of the note by hand
 */
const counted = (byHand: number, byRefund: number, back: number, refundFirst = false) => {
    const note = (hand: boolean, units: number) => ({
        byHand: hand,
        goods: units === 0 ? [] : [{ productId: BOOK, title: 'Book', units }]
    });
    const notes = [note(true, byHand), note(false, byRefund)];
    const over = overCreditedProducts(
        refundFirst ? notes.toReversed() : notes,
        new Map([[BOOK, back]])
    );
    return reversalRefusalOf(goods, {
        ...clear,
        overCredited: new Set(over.map(({ productId }) => productId))
    });
};

describe('reversalRefusalOf: goods credited by hand', () => {
    it.each([
        ['a duplicate, the note by hand first', 1, 1, 1, false],
        ['a duplicate, the refund first', 1, 1, 1, true],
        ['two real books, one never recorded as back (staff stop in the window)', 1, 1, 1, false],
        ['two by hand, one returned', 2, 1, 1, false],
        ['two by hand, two returns, one refunded', 2, 1, 2, false]
    ])('offers %s', (_case, byHand, byRefund, back, refundFirst) => {
        expect(counted(byHand, byRefund, back, refundFirst)).toBeUndefined();
    });

    it.each([
        ['two real books, both recorded', 1, 1, 2],
        ['goods by hand after a lost chargeback, returned', 1, 0, 1],
        ['goods by hand after a lost chargeback, never returned', 1, 0, 0]
    ])('refuses %s', (_case, byHand, byRefund, back) => {
        expect(counted(byHand, byRefund, back)).toBe('not-reversible');
    });

    it('refuses a refund’s own note and a correction, whatever is over-credited', () => {
        const order = { ...clear, overCredited: new Set([BOOK]) };

        expect(reversalRefusalOf({ ...goods, refundId: 'r1' }, order)).toBe('not-reversible');
        expect(reversalRefusalOf({ ...goods, reason: 'correction' }, order)).toBe('not-reversible');
    });

    it('takes as goodwill no correction, no note for returned goods and no note naming a product', () => {
        for (const note of [
            { ...goodwill, reason: 'correction' },
            { ...goodwill, reason: 'return' },
            { ...goodwill, lines: [{ productId: BOOK }] }
        ])
            expect(reversalRefusalOf(note, clear)).toBe('not-reversible');
    });

    it('refuses a note on a replaced invoice', () => {
        expect(reversalRefusalOf({ ...goodwill, onLiveInvoice: false }, clear)).toBe(
            'not-reversible'
        );
    });
});

describe('reversalRefusalOf: the whole payment back', () => {
    const order = { ...clear, wholeBack: true, overCredited: new Set([BOOK]) };

    it('is never offered, goodwill and goods alike', () => {
        expect(reversalRefusalOf(goodwill, order)).toBe('whole-payment-back');
        expect(reversalRefusalOf(goods, order)).toBe('whole-payment-back');
    });

    it('answers "not reversible" first for a note that never was', () => {
        expect(reversalRefusalOf({ ...goods, refundId: 'r1' }, order)).toBe('not-reversible');
    });
});

describe('reversalRefusalOf: a refund’s note on its way', () => {
    const waiting = { ...clear, refundWithoutNote: true };

    it('refuses while a settled refund has no note and the invoice has something left', () => {
        expect(reversalRefusalOf(goodwill, waiting)).toBe('refund-on-its-way');
    });

    it('offers it once nothing is left: that refund gets no note, ever', () => {
        expect(reversalRefusalOf(goodwill, { ...waiting, creditLeft: false })).toBeUndefined();
    });

    it('offers it on an order with a debit note, something left or not', () => {
        expect(reversalRefusalOf(goodwill, { ...waiting, hasDebitNote: true })).toBeUndefined();
    });

    it('names the whole payment before the refund on its way', () => {
        expect(reversalRefusalOf(goodwill, { ...waiting, wholeBack: true })).toBe(
            'whole-payment-back'
        );
    });
});
