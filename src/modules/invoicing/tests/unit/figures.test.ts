/**
 * @module
 * `figuresOfParts` over `creditShares` — the figures of a partial credit note add up: VAT is
 * extracted once per row and the gross reconciles to the refunded amount, to the cent.
 */
import { creditShares, roomPerRow, type CreditableInvoice } from '../../domain';
import { figuresOfParts } from '../../services/figures';

/** An invoice's S row: VAT is `rate`, the gross is `grossAmount`. */
const row = (rate: number, grossAmount: string) => ({ category: 'S' as const, rate, grossAmount });

/** An invoice of 122.00 at 22% and 110.00 at 10% — 232.00 gross in all. */
const invoice: CreditableInvoice = {
    currency: 'EUR',
    lines: [],
    shippingByRate: [],
    taxSummary: [row(0.1, '110.00'), row(0.22, '122.00')]
};

/**
 * The figures of a credit note refunding `amount` of `source`, inside the room the invoice has.
 * @param source - the invoice
 * @param amount - the refunded gross amount
 */
const figuresOf = (source: CreditableInvoice, amount: string) =>
    figuresOfParts(
        creditShares(source, amount, 'Refund', roomPerRow(source.taxSummary, [], source.currency)),
        source.currency
    );

describe('figuresOfParts', () => {
    it('reconciles: the derived gross across the summary rows is exactly the refunded amount', () => {
        const figures = figuresOf(invoice, '50.00');

        const gross = figures.taxSummary.reduce(
            (sum, summary) => sum + Number(summary.grossAmount),
            0
        );
        expect(Math.round(gross * 100)).toBe(5000);
        expect(Number(figures.netTotal) + Number(figures.taxTotal)).toBeCloseTo(50, 2);
        expect(figures.grandTotal).toBe('50.00');
    });

    it('carries no shipping of its own when the refund pays back none', () => {
        const figures = figuresOf(invoice, '50.00');

        expect(figures.shippingNetAmount).toBe('0.00');
        expect(figures.shippingByRate).toEqual([]);
    });

    it('refunding 10.00 of 62.30: 2.92 at 10%, 7.08 at 22%, each row taxed once', () => {
        /**
         * 10%: round(292 x 0.1/1.1) = round(26.55) = 27, net 265.
         * 22%: round(708 x 0.22/1.22) = round(127.67) = 128, net 580.
         */
        const mixed: CreditableInvoice = {
            currency: 'EUR',
            lines: [],
            shippingByRate: [],
            taxSummary: [row(0.1, '18.25'), row(0.22, '44.05')]
        };

        const figures = figuresOf(mixed, '10.00');

        expect(figures.taxSummary).toEqual([
            { category: 'S', rate: 0.1, netAmount: '2.65', taxAmount: '0.27', grossAmount: '2.92' },
            { category: 'S', rate: 0.22, netAmount: '5.80', taxAmount: '1.28', grossAmount: '7.08' }
        ]);
        expect(figures.netTotal).toBe('8.45');
        expect(figures.taxTotal).toBe('1.55');
    });

    it('a zero-decimal currency (JPY) refunds whole yen and rounds the VAT to a whole yen', () => {
        // 105 yen at 8%: round(105 x 0.08/1.08) = round(7.78) = 8, net 97.
        const yen: CreditableInvoice = {
            currency: 'JPY',
            lines: [],
            shippingByRate: [],
            taxSummary: [row(0.08, '315')]
        };

        expect(figuresOf(yen, '105').taxSummary).toEqual([
            { category: 'S', rate: 0.08, netAmount: '97', taxAmount: '8', grossAmount: '105' }
        ]);
    });

    it("credits a returned book at the book's row only", () => {
        const withBook: CreditableInvoice = {
            currency: 'EUR',
            lines: [
                {
                    productId: '64b64c4f4f4f4f4f4f4f4f01',
                    title: 'Book',
                    quantity: 2,
                    unitPrice: '11.00',
                    taxRate: 0.1
                }
            ],
            shippingByRate: [],
            taxSummary: [row(0.1, '24.20'), row(0.22, '71.00')]
        };
        const split = creditShares(
            withBook,
            '11.00',
            'Refund',
            roomPerRow(withBook.taxSummary, [], 'EUR'),
            { lines: [{ productId: '64b64c4f4f4f4f4f4f4f4f01', quantity: 1 }], shipping: '0.00' }
        );

        expect(figuresOfParts(split, 'EUR').taxSummary).toEqual([
            {
                category: 'S',
                rate: 0.1,
                netAmount: '10.00',
                taxAmount: '1.00',
                grossAmount: '11.00'
            }
        ]);
        expect(split.lines.map((line) => line.returnedUnits)).toEqual([1]);
    });

    it('a negative adjustment line lowers its row and the grand total', () => {
        const figures = figuresOfParts(
            {
                lines: [
                    {
                        title: 'Kept',
                        quantity: 1,
                        unitPrice: '30.00',
                        taxRate: 0.22,
                        vatCategory: 'S'
                    },
                    {
                        title: 'Adjusts',
                        quantity: -1,
                        unitPrice: '5.00',
                        taxRate: 0.22,
                        vatCategory: 'S'
                    }
                ],
                shipping: []
            },
            'EUR'
        );

        expect(figures.grandTotal).toBe('25.00');
        expect(figures.taxSummary).toEqual([
            {
                category: 'S',
                rate: 0.22,
                netAmount: '20.49',
                taxAmount: '4.51',
                grossAmount: '25.00'
            }
        ]);
    });
});
