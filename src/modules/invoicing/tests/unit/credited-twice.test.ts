/**
 * @module
 * The two pure questions behind the "Possible double credit" to-do: whether the refunds returned the
 * whole payment, and whether a refund's note and a note by hand credit the same money. Reversed and
 * correction notes never reach these functions; the service leaves them out, and
 * `../integration/credited-twice.test.ts` covers that.
 */
import {
    creditedTwice,
    overCreditedProducts,
    returnedInFull,
    type CountedGoods,
    type CountedNote
} from '../../domain';

/** €160.00 paid: a €100.00 lamp and four books at €15.00. */
const PAID = { grandTotal: '160.00', currency: 'EUR' };

/** A product on a note: `units` of the book. */
const book = (units: number): CountedGoods => ({ productId: 'book', title: 'Book', units });

/** A note staff issued by hand: goods when it names units, goodwill when it names none. */
const byHand = (id: string, units = 0, onLiveInvoice = true): CountedNote => ({
    id,
    byHand: true,
    onLiveInvoice,
    namesGoods: units > 0,
    goods: units > 0 ? [book(units)] : []
});

/** A refund's note: it names goods when it carries units, and none otherwise. */
const refund = (id: string, units = 0): CountedNote => ({
    id,
    byHand: false,
    onLiveInvoice: true,
    namesGoods: units > 0,
    goods: units > 0 ? [book(units)] : []
});

describe('returnedInFull', () => {
    it.each([
        ['100.00 and 60.00', ['100.00', '60.00'], 'exactly'],
        ['155.00', ['155.00'], 'no'],
        ['165.00', ['165.00'], 'above'],
        ['nothing', [], 'no']
    ] as const)('refunds of %s of 160.00 are %s', (_name, amounts, expected) => {
        const refunds = amounts.map((amount, index) => ({ refundId: `r${index}`, amount }));

        expect(returnedInFull(refunds, PAID)).toBe(expected);
    });

    it('takes the amount of the refund being written over the stored one', () => {
        const stored = { refundId: 'r1', amount: '160.00' };
        const writing = { refundId: 'r1', amount: '100.00' };

        expect(returnedInFull([stored, writing], PAID)).toBe('no');
    });
});

describe('overCreditedProducts', () => {
    it.each([
        ['1 by hand and 1 refunded, 1 back', 1, 1, 1, [{ credited: 2, back: 1 }]],
        ['2 by hand and 1 refunded, 1 back', 2, 1, 1, [{ credited: 3, back: 1 }]],
        ['2 by hand and 1 refunded, 2 back', 2, 1, 2, [{ credited: 3, back: 2 }]],
        ['1 by hand and 1 refunded, 2 back', 1, 1, 2, []],
        ['1 by hand and none refunded, 1 back', 1, 0, 1, []],
        ['1 by hand and none refunded, none back', 1, 0, 0, []],
        ['none by hand and 2 refunded, 1 back', 0, 2, 1, []]
    ] as const)('%s', (_name, handUnits, refundUnits, back, expected) => {
        const notes = [byHand('h', handUnits), refund('r', refundUnits)];

        expect(overCreditedProducts(notes, new Map([['book', back]]))).toEqual(
            expected.map((figures) => ({ productId: 'book', title: 'Book', ...figures }))
        );
    });

    it('sums the units of a product over several notes of each kind', () => {
        const notes = [byHand('h1', 1), byHand('h2', 1), refund('r1', 1), refund('r2', 1)];

        expect(overCreditedProducts(notes, new Map([['book', 3]]))).toEqual([
            { productId: 'book', title: 'Book', credited: 4, back: 3 }
        ]);
    });
});

describe('overCreditedProducts, with one refund naming a product on two lines', () => {
    const twoLines: CountedNote = { ...refund('r', 1), goods: [book(1), book(1)] };

    it('sums the two lines', () => {
        expect(overCreditedProducts([byHand('h', 1), twoLines], new Map([['book', 2]]))).toEqual([
            { productId: 'book', title: 'Book', credited: 3, back: 2 }
        ]);
    });

    it('is silent once all three are back', () => {
        expect(overCreditedProducts([byHand('h', 1), twoLines], new Map([['book', 3]]))).toEqual(
            []
        );
    });
});

describe('creditedTwice', () => {
    it('lists both notes and the units, for goods credited twice', () => {
        expect(creditedTwice([byHand('h', 1)], refund('r', 1), new Map([['book', 1]]))).toEqual({
            units: [{ productId: 'book', title: 'Book', credited: 2, back: 1 }],
            notes: ['h', 'r']
        });
    });

    it('counts a note by hand on a replaced invoice, since the returns count the whole order', () => {
        const replaced = byHand('h', 1, false);

        expect(creditedTwice([replaced], refund('r', 1), new Map([['book', 1]]))).toMatchObject({
            notes: ['h', 'r']
        });
    });

    it('lists both notes and no units for goodwill, then a refund naming no goods', () => {
        expect(creditedTwice([byHand('h')], refund('r'), new Map())).toEqual({
            units: [],
            notes: ['h', 'r']
        });
    });

    it('is silent for goodwill, then a refund of goods', () => {
        expect(
            creditedTwice([byHand('h')], refund('r', 1), new Map([['book', 1]]))
        ).toBeUndefined();
    });

    it('is silent for a refund naming no goods beside a note by hand on a replaced invoice', () => {
        expect(creditedTwice([byHand('h', 0, false)], refund('r'), new Map())).toBeUndefined();
    });

    it('lists the notes oldest first, whichever rule each is part of', () => {
        const earlier = [byHand('h1', 1), refund('r1', 1), byHand('h2')];

        expect(creditedTwice(earlier, refund('r2'), new Map([['book', 1]]))).toEqual({
            units: [{ productId: 'book', title: 'Book', credited: 2, back: 1 }],
            notes: ['h1', 'r1', 'h2', 'r2']
        });
    });

    it('is silent when the new note is part of neither rule, whatever earlier notes show', () => {
        const earlier = [byHand('h', 1), refund('r1', 1)];
        const other: CountedNote = {
            ...refund('r2'),
            namesGoods: true,
            goods: [{ productId: 'lamp', title: 'Lamp', units: 1 }]
        };

        expect(creditedTwice(earlier, other, new Map([['book', 1]]))).toBeUndefined();
    });
});
