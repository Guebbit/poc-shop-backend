/**
 * @module
 * `creditShares` — splitting a refunded amount over an invoice's VAT rows (category and rate), inside
 * what each row has left. Pure data in, lines out, so the arithmetic is pinned here without a
 * database or the tax function; `src/modules/invoicing/tests/unit/figures.test.ts` pins that the
 * figures add up, and `src/modules/invoicing/tests/integration/issue-credit-note.test.ts` covers it
 * through the real refund.
 */
import { creditShares, roomPerRow, type CreditableInvoice, type GrossRow } from '../../domain';

/** An S row of the invoice's summary. */
const row = (rate: number, grossAmount: string): GrossRow => ({ category: 'S', rate, grossAmount });

/**
 * What each row of `source` has left once `credited` took its part.
 * @param source - the invoice
 * @param credited - the rows earlier credit notes took
 */
const roomOf = (source: CreditableInvoice, credited: GrossRow[][] = []) =>
    roomPerRow(source.taxSummary, credited, source.currency);

/** An invoice of 122.00 at 22% and 110.00 at 10% — 232.00 gross in all. */
const invoice: CreditableInvoice = {
    currency: 'EUR',
    lines: [],
    shippingByRate: [],
    taxSummary: [row(0.1, '110.00'), row(0.22, '122.00')]
};

describe('creditShares', () => {
    it('spreads the refunded amount over the rows in proportion to what each collected', () => {
        const { lines } = creditShares(invoice, '23.20', 'Refund', roomOf(invoice));

        expect(lines.map((line) => [line.taxRate, line.unitPrice])).toEqual([
            [0.1, '11.00'],
            [0.22, '12.20']
        ]);
    });

    it('never invents a rate — every line carries one the invoice charged', () => {
        const { lines } = creditShares(invoice, '0.07', 'Refund', roomOf(invoice));

        for (const line of lines) expect([0.1, 0.22]).toContain(line.taxRate);
    });

    it('leaves out a row whose share rounds to nothing', () => {
        const { lines } = creditShares(invoice, '0.01', 'Refund', roomOf(invoice));

        expect(lines).toHaveLength(1);
        expect(lines[0].unitPrice).toBe('0.01');
    });

    it('gives the odd cent to the heaviest row', () => {
        // 1000 cents by gross weight 1825 : 4405 -> floor 292 and 707; the odd cent goes to 22%.
        const mixed: CreditableInvoice = {
            ...invoice,
            taxSummary: [row(0.1, '18.25'), row(0.22, '44.05')]
        };

        expect(
            creditShares(mixed, '10.00', 'Refund', roomOf(mixed)).lines.map(
                (line) => line.unitPrice
            )
        ).toEqual(['2.92', '7.08']);
    });

    it('keeps two rows of one rate apart when their categories differ', () => {
        const zeroAndExempt: CreditableInvoice = {
            currency: 'EUR',
            lines: [
                { title: 'Z', quantity: 1, unitPrice: '10.00', taxRate: 0, vatCategory: 'Z' },
                {
                    title: 'E',
                    quantity: 1,
                    unitPrice: '10.00',
                    taxRate: 0,
                    vatCategory: 'E',
                    vatExemptionReason: 'art_10',
                    naturaCode: 'N4'
                }
            ],
            shippingByRate: [],
            taxSummary: [
                { category: 'Z', rate: 0, grossAmount: '10.00' },
                { category: 'E', rate: 0, grossAmount: '10.00' }
            ]
        };

        const { lines } = creditShares(zeroAndExempt, '10.00', 'Refund', roomOf(zeroAndExempt));

        expect(lines.map((line) => [line.vatCategory, line.unitPrice])).toEqual([
            ['Z', '5.00'],
            ['E', '5.00']
        ]);
        // The exempt row carries its reason and Natura code, copied from the line it came from.
        expect(lines[1]).toMatchObject({ vatExemptionReason: 'art_10', naturaCode: 'N4' });
    });
});

describe('creditShares — what each row has left', () => {
    it('weighs a goodwill by what each row has left, not by what it first collected', () => {
        // 100.00 at 10 % and 100.00 at 22 %, with 50.00 of the 22 % goods already credited.
        const even: CreditableInvoice = {
            currency: 'EUR',
            lines: [],
            shippingByRate: [],
            taxSummary: [row(0.1, '100.00'), row(0.22, '100.00')]
        };

        const { lines } = creditShares(
            even,
            '60.00',
            'Goodwill',
            roomOf(even, [[row(0.22, '50.00')]])
        );

        expect(lines.map((line) => [line.taxRate, line.unitPrice])).toEqual([
            [0.1, '40.00'],
            [0.22, '20.00']
        ]);
    });

    it('never takes more from a row than it has left, whatever the refund', () => {
        // 100.00 of the 10% row is already credited: 10.00 left there, 122.00 at 22%.
        const room = roomOf(invoice, [[row(0.1, '100.00')]]);

        const { lines, uncovered } = creditShares(invoice, '132.00', 'Refund', room);

        expect(lines.map((line) => [line.taxRate, line.unitPrice])).toEqual([
            [0.1, '10.00'],
            [0.22, '122.00']
        ]);
        expect(uncovered).toBe(0);
    });

    it('answers what no row had room for as uncovered', () => {
        const { lines, uncovered } = creditShares(invoice, '300.00', 'Refund', roomOf(invoice));

        expect(lines.map((line) => line.unitPrice)).toEqual(['110.00', '122.00']);
        expect(uncovered).toBe(6800);
    });

    it('writes no line at all when every row is already credited', () => {
        const room = roomOf(invoice, [[row(0.1, '110.00'), row(0.22, '122.00')]]);

        const { lines, uncovered } = creditShares(invoice, '30.00', 'Refund', room);

        expect(lines).toEqual([]);
        expect(uncovered).toBe(3000);
    });
});

describe('creditShares — a refund for specific goods', () => {
    const BOOK = '64b64c4f4f4f4f4f4f4f4f01';
    const LAMP = '64b64c4f4f4f4f4f4f4f4f02';

    /**
     * A book at 10% (2 x 11.00) and a lamp at 22% (1 x 61.00), with 12.20 of delivery split
     * 2.20 / 10.00 between the two rows.
     */
    const mixed: CreditableInvoice = {
        currency: 'EUR',
        lines: [
            { productId: BOOK, title: 'Book', quantity: 2, unitPrice: '11.00', taxRate: 0.1 },
            { productId: LAMP, title: 'Lamp', quantity: 1, unitPrice: '61.00', taxRate: 0.22 }
        ],
        shippingByRate: [row(0.1, '2.20'), row(0.22, '10.00')],
        taxSummary: [row(0.1, '24.20'), row(0.22, '71.00')]
    };

    it("credits a returned book at the book's row only, and says how many units came back", () => {
        const { lines, shipping } = creditShares(mixed, '11.00', 'Refund', roomOf(mixed), {
            lines: [{ productId: BOOK, quantity: 1 }],
            shipping: '0.00'
        });

        expect(lines).toHaveLength(1);
        expect(lines[0]).toMatchObject({
            productId: BOOK,
            title: 'Book',
            quantity: 1,
            unitPrice: '11.00',
            taxRate: 0.1,
            returnedUnits: 1
        });
        expect(shipping).toEqual([]);
    });

    it('credits refunded delivery at the rows the invoice charged it at, kept apart from the lines', () => {
        const { lines, shipping } = creditShares(mixed, '95.20', 'Refund', roomOf(mixed), {
            lines: [
                { productId: BOOK, quantity: 2 },
                { productId: LAMP, quantity: 1 }
            ],
            shipping: '12.20'
        });

        expect(lines.map((line) => [line.taxRate, line.quantity, line.unitPrice])).toEqual([
            [0.1, 2, '11.00'],
            [0.22, 1, '61.00']
        ]);
        expect(shipping.map((share) => [share.rate, share.gross])).toEqual([
            [0.1, 220],
            [0.22, 1000]
        ]);
    });

    it('spreads a refund smaller than its goods (a deduction) as one line of what was refunded', () => {
        // The lamp alone came back, 6.00 kept for handling: 55.00 refunded, all of it at 22%.
        const { lines } = creditShares(mixed, '55.00', 'Refund', roomOf(mixed), {
            lines: [{ productId: LAMP, quantity: 1 }],
            shipping: '0.00'
        });

        expect(lines).toHaveLength(1);
        expect(lines[0]).toMatchObject({
            quantity: 1,
            unitPrice: '55.00',
            taxRate: 0.22,
            returnedUnits: 1
        });
    });

    it('caps a returned line at its row room and moves the rest to a row with room, labelled as that product', () => {
        // 20.00 of the 24.20 at 10% is gone: 4.20 fits there, the other 17.80 goes to the 22% row.
        const room = roomOf(mixed, [[row(0.1, '20.00')]]);

        const { lines, uncovered } = creditShares(mixed, '22.00', 'Refund', room, {
            lines: [{ productId: BOOK, quantity: 2 }],
            shipping: '0.00'
        });

        expect(lines.map((line) => [line.title, line.taxRate, line.unitPrice])).toEqual([
            ['Book', 0.1, '4.20'],
            ['Book', 0.22, '17.80']
        ]);
        // The units that came back are told once, on the capped line.
        expect(lines.map((line) => line.returnedUnits)).toEqual([2, undefined]);
        expect(uncovered).toBe(0);
    });

    it('calls the rest uncovered only when no row has room at all', () => {
        const room = roomOf(mixed, [[row(0.1, '24.20'), row(0.22, '60.00')]]);

        const { uncovered } = creditShares(mixed, '22.00', 'Refund', room, {
            lines: [{ productId: BOOK, quantity: 2 }],
            shipping: '0.00'
        });

        // 11.00 is left at 22%, none at 10%: 22.00 asked, 11.00 placed.
        expect(uncovered).toBe(1100);
    });

    it('falls back to every row when no returned line is on the invoice', () => {
        const { lines } = creditShares(mixed, '95.20', 'Refund', roomOf(mixed), {
            lines: [{ productId: '64b64c4f4f4f4f4f4f4f4fff', quantity: 1 }],
            shipping: '0.00'
        });

        expect(lines.map((line) => line.unitPrice)).toEqual(['24.20', '71.00']);
    });
});

/** What the note says of each line, the product and the units included. */
const told = (lines: ReturnType<typeof creditShares>['lines']) =>
    lines.map((line) => [
        line.productId,
        line.quantity,
        line.unitPrice,
        line.taxRate,
        line.returnedUnits
    ]);

describe('creditShares — goods whose whole amount moved, or that were free', () => {
    const LAMP = '64b64c4f4f4f4f4f4f4f4f02';
    const BOOK = '64b64c4f4f4f4f4f4f4f4f01';
    const SAMPLE = '64b64c4f4f4f4f4f4f4f4f03';

    /** A lamp at 22% (1 x 100.00) and four books at 10% (4 x 15.00). */
    const books: CreditableInvoice = {
        currency: 'EUR',
        lines: [
            { productId: LAMP, title: 'Lamp', quantity: 1, unitPrice: '100.00', taxRate: 0.22 },
            { productId: BOOK, title: 'Book', quantity: 4, unitPrice: '15.00', taxRate: 0.1 }
        ],
        shippingByRate: [],
        taxSummary: [row(0.1, '60.00'), row(0.22, '100.00')]
    };

    it('keeps the product and its unit, at zero, when all of its money moved to another row', () => {
        // 40.00 of goodwill took 15.00 at 10%, then three books took the other 45.00.
        const room = roomOf(books, [[row(0.1, '15.00'), row(0.22, '25.00')], [row(0.1, '45.00')]]);

        const { lines, uncovered } = creditShares(books, '15.00', 'Refund', room, {
            lines: [{ productId: BOOK, quantity: 1 }],
            shipping: '0.00'
        });

        expect(told(lines)).toEqual([
            [BOOK, 1, '0.00', 0.1, 1],
            [undefined, 1, '15.00', 0.22, undefined]
        ]);
        expect(uncovered).toBe(0);
    });

    it('keeps the quantity of two units on the line at zero', () => {
        // 80.00 of goodwill took 30.00 at 10%, then two books took the other 30.00.
        const room = roomOf(books, [[row(0.1, '30.00'), row(0.22, '50.00')], [row(0.1, '30.00')]]);

        const { lines } = creditShares(books, '30.00', 'Refund', room, {
            lines: [{ productId: BOOK, quantity: 2 }],
            shipping: '0.00'
        });

        expect(told(lines)).toEqual([
            [BOOK, 2, '0.00', 0.1, 2],
            [undefined, 1, '30.00', 0.22, undefined]
        ]);
    });

    it('records a free product that came back beside a paid one', () => {
        const withSample: CreditableInvoice = {
            currency: 'EUR',
            lines: [
                { productId: LAMP, title: 'Lamp', quantity: 2, unitPrice: '100.00', taxRate: 0.22 },
                {
                    productId: SAMPLE,
                    title: 'Sample',
                    quantity: 2,
                    unitPrice: '0.00',
                    taxRate: 0.22
                }
            ],
            shippingByRate: [],
            taxSummary: [row(0.22, '200.00')]
        };

        const { lines } = creditShares(withSample, '100.00', 'Refund', roomOf(withSample), {
            lines: [
                { productId: LAMP, quantity: 1 },
                { productId: SAMPLE, quantity: 1 }
            ],
            shipping: '0.00'
        });

        expect(told(lines)).toEqual([
            [LAMP, 1, '100.00', 0.22, 1],
            [SAMPLE, 1, '0.00', 0.22, 1]
        ]);
    });
});
