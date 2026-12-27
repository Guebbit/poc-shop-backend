/**
 * @module
 * `remainderParts` — what an invoice still stands for after credit notes took part of it: the
 * products with units left, the delivery not yet taken back, and one adjustment line per VAT row that
 * makes the row come out exactly. Pure data in, lines out;
 * `src/modules/invoicing/tests/integration/correct-invoice.test.ts` covers it through a real correction.
 */
import { toMinorUnits } from '@domain-primitives/money';
import {
    blockingOnRow,
    remainderParts,
    type BlockableNote,
    type CreditableInvoice,
    type FrozenLine,
    type GrossRow
} from '../../domain';

/** An S row of a summary. */
const row = (rate: number, grossAmount: string): GrossRow => ({ category: 'S', rate, grossAmount });

/** One order id. */
const X = '64b64c4f4f4f4f4f4f4f4f01';

/** Another order id. */
const Y = '64b64c4f4f4f4f4f4f4f4f02';

/** X, 100.00 at 22%, and Y, 100.00 at 10%. */
const invoice: CreditableInvoice = {
    currency: 'EUR',
    lines: [
        { productId: X, title: 'X', quantity: 1, unitPrice: '100.00', taxRate: 0.22 },
        { productId: Y, title: 'Y', quantity: 1, unitPrice: '100.00', taxRate: 0.1 }
    ],
    shippingByRate: [],
    taxSummary: [row(0.1, '100.00'), row(0.22, '100.00')]
};

describe('remainderParts', () => {
    it('is the whole invoice, line by line, when nothing was credited', () => {
        const parts = remainderParts(invoice, [], 'Adjusts');

        expect(parts?.lines.map((line) => [line.title, line.quantity])).toEqual([
            ['X', 1],
            ['Y', 1]
        ]);
        expect(parts?.adjustments).toEqual([]);
    });

    it('lets a returned product go and nets the money a goodwill took with one negative line', () => {
        // 50.00 goodwill (25.00 at each row), then X returned and capped at the 75.00 left at 22%.
        const notes = [
            { taxSummary: [row(0.1, '25.00'), row(0.22, '25.00')], shippingByRate: [], lines: [] },
            {
                taxSummary: [row(0.22, '75.00')],
                shippingByRate: [],
                lines: [
                    {
                        productId: X,
                        title: 'X',
                        quantity: 1,
                        unitPrice: '75.00',
                        taxRate: 0.22,
                        returnedUnits: 1
                    }
                ]
            }
        ];

        const parts = remainderParts(invoice, notes, 'Adjusts');

        expect(parts?.lines.map((line) => [line.title, line.quantity, line.unitPrice])).toEqual([
            ['Y', 1, '100.00'],
            // BR-27: the price stays positive, the quantity carries the sign.
            ['Adjusts', -1, '25.00']
        ]);
        expect(parts?.lines[1]).toMatchObject({ taxRate: 0.1, vatCategory: 'S' });
        expect(parts?.adjustments).toEqual([{ category: 'S', rate: 0.1, amount: -2500 }]);
    });

    it('comes out Y €100 @10 % and an adjustment of −€50 @10 % for the capped-return example, nothing at 22 %', () => {
        // €50 goodwill (25 + 25), then X returned: 75 fits at 22 %, the 25 that does not goes to 10 %.
        const notes = [
            { taxSummary: [row(0.1, '25.00'), row(0.22, '25.00')], shippingByRate: [], lines: [] },
            {
                taxSummary: [row(0.1, '25.00'), row(0.22, '75.00')],
                shippingByRate: [],
                lines: [
                    {
                        productId: X,
                        title: 'X',
                        quantity: 1,
                        unitPrice: '75.00',
                        taxRate: 0.22,
                        returnedUnits: 1
                    },
                    { title: 'X', quantity: 1, unitPrice: '25.00', taxRate: 0.1 }
                ]
            }
        ];

        const parts = remainderParts(invoice, notes, 'Adjusts');

        expect(
            parts?.lines.map((line) => [line.title, line.taxRate, line.quantity, line.unitPrice])
        ).toEqual([
            ['Y', 0.1, 1, '100.00'],
            ['Adjusts', 0.1, -1, '50.00']
        ]);
        expect(parts?.adjustments).toEqual([{ category: 'S', rate: 0.1, amount: -5000 }]);
    });

    it('adds a positive line when the units that came back were credited for less than they cost', () => {
        const twoOfX: CreditableInvoice = {
            ...invoice,
            lines: [{ productId: X, title: 'X', quantity: 2, unitPrice: '50.00', taxRate: 0.22 }],
            taxSummary: [row(0.22, '100.00')]
        };
        const notes = [
            {
                taxSummary: [row(0.22, '30.00')],
                shippingByRate: [],
                lines: [
                    {
                        productId: X,
                        title: 'X',
                        quantity: 1,
                        unitPrice: '30.00',
                        taxRate: 0.22,
                        returnedUnits: 1
                    }
                ]
            }
        ];

        const parts = remainderParts(twoOfX, notes, 'Adjusts');

        expect(parts?.lines.map((line) => [line.title, line.quantity, line.unitPrice])).toEqual([
            ['X', 1, '50.00'],
            ['Adjusts', 1, '20.00']
        ]);
        expect(parts?.adjustments[0]?.amount).toBe(2000);
    });

    it('keeps the delivery no credit note took back, per row', () => {
        const shipped: CreditableInvoice = {
            ...invoice,
            shippingByRate: [row(0.1, '2.20'), row(0.22, '10.00')],
            taxSummary: [row(0.1, '102.20'), row(0.22, '110.00')]
        };
        const notes = [
            { taxSummary: [row(0.1, '2.20')], shippingByRate: [row(0.1, '2.20')], lines: [] }
        ];

        const parts = remainderParts(shipped, notes, 'Adjusts');

        expect(parts?.shipping.map((share) => [share.rate, share.gross])).toEqual([[0.22, 1000]]);
    });

    it('is nothing once every row was credited', () => {
        const everything = [{ taxSummary: invoice.taxSummary, shippingByRate: [], lines: [] }];

        expect(remainderParts(invoice, everything, 'Adjusts')).toBeUndefined();
    });
});

/** A line with no product, as goodwill, a refund with no goods, a spill or an adjustment writes it. */
const noProduct = (taxRate: number, unitPrice: string, quantity = 1): FrozenLine => ({
    title: 'Goodwill',
    quantity,
    unitPrice,
    taxRate
});

/** A credit note holding `lines`. */
const note = (number: string, lines: FrozenLine[], reversible = true): BlockableNote => ({
    id: `id-${number}`,
    number,
    total: toMinorUnits('40.00', 'EUR'),
    reversible,
    lines
});

describe('blockingOnRow', () => {
    it('is nothing when no note holds an amount of no product', () => {
        expect(blockingOnRow(invoice, [], X)).toBeUndefined();
    });

    it('names a goodwill note on the fixed product’s row, with its amount there and its total', () => {
        const block = blockingOnRow(invoice, [note('CN-1', [noProduct(0.22, '20.00')])], X);

        expect(
            block?.notes.map((blocking) => [blocking.number, blocking.amount, blocking.total])
        ).toEqual([['CN-1', toMinorUnits('20.00', 'EUR'), toMinorUnits('40.00', 'EUR')]]);
        expect(block?.adjustment).toBeUndefined();
    });

    it('ignores a note whose no-product amount sits on another row', () => {
        expect(
            blockingOnRow(invoice, [note('CN-1', [noProduct(0.1, '20.00')])], X)
        ).toBeUndefined();
    });

    it('ignores a return note’s goods line: it retags by product', () => {
        const goods: FrozenLine = {
            productId: X,
            title: 'X',
            quantity: 1,
            unitPrice: '100.00',
            taxRate: 0.22,
            returnedUnits: 1
        };

        expect(blockingOnRow(invoice, [note('CN-1', [goods])], X)).toBeUndefined();
    });

    it('counts a spill line of a return note, a refund with no goods and a note staff cannot reverse alike', () => {
        const block = blockingOnRow(
            invoice,
            [
                note('CN-1', [noProduct(0.22, '5.00')]),
                note('CN-2', [noProduct(0.22, '7.00')], false)
            ],
            X
        );

        expect(block?.notes.map((blocking) => [blocking.number, blocking.reversible])).toEqual([
            ['CN-1', true],
            ['CN-2', false]
        ]);
    });

    it('names an adjustment line of the invoice itself on the row, signed', () => {
        const reissued: CreditableInvoice = {
            ...invoice,
            lines: [...invoice.lines, noProduct(0.22, '20.00', -1)]
        };

        const block = blockingOnRow(reissued, [], X);

        expect(block?.notes).toEqual([]);
        expect(block?.adjustment).toBe(toMinorUnits('-20.00', 'EUR'));
    });
});
