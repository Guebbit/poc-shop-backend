/**
 * `freezeOrderLines` — the order lines an order freezes at checkout, from a catalogue row and a
 * quantity. Needs the database: each line's VAT rate is the shop's dated entry for its tax class
 * (`tax-rules`), seeded here from the starting rates.
 */

import { Types } from 'mongoose';
import { registerTranslationPort, type TranslationPort } from '@kernel/translation';
import { freezeOrderLines } from '../../services/snapshot';
import { setupTestDb } from '@tests/setup-test-db';
import {
    seedStartingRates,
    seedStartingRules,
    startingRate
} from '@modules/tax-rules/tests/factories';

setupTestDb();
beforeEach(seedStartingRates);

/** A port double whose methods are jest mocks by default, overridable per test. */
const fakePort = (overrides: Partial<TranslationPort> = {}): TranslationPort => ({
    resolve: jest.fn().mockResolvedValue(new Map()),
    removeAll: jest.fn().mockResolvedValue(0),
    search: jest.fn().mockResolvedValue([]),
    plan: jest.fn().mockResolvedValue({ planned: [] }),
    write: jest.fn().mockResolvedValue(undefined),
    readAll: jest.fn().mockResolvedValue(new Map()),
    readServed: jest.fn().mockResolvedValue(new Map()),
    canPreviewDrafts: () => false,
    ...overrides
});

afterEach(() => registerTranslationPort(undefined));

describe('freezeOrderLines', () => {
    it("resolves an absent taxClass to the shop's standard rate", async () => {
        registerTranslationPort(fakePort());

        const [item] = await freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Dog Bed', price: '10.00' }],
            [1]
        );

        expect(item.product.taxRate).toBe(startingRate('standard'));
    });

    it('resolves "reduced" to the reduced rate, not the standard one', async () => {
        registerTranslationPort(fakePort());

        const [item] = await freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Book', price: '10.00', taxClass: 'reduced' }],
            [1]
        );

        expect(item.product.taxRate).toBe(startingRate('reduced'));
    });

    it('freezes the product’s weight onto the line, same as every other field', () => {
        registerTranslationPort(fakePort());

        return freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Dog Bed', price: '10.00', weight: 2500 }],
            [1]
        ).then(([item]) => {
            expect(item.product.weight).toBe(2500);
        });
    });

    it('leaves weight absent when the product has none, rather than defaulting it', () => {
        registerTranslationPort(fakePort());

        return freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Dog Bed', price: '10.00' }],
            [1]
        ).then(([item]) => {
            expect(item.product.weight).toBeUndefined();
        });
    });

    it('freezes the product’s sku onto the line, same as every other field', () => {
        registerTranslationPort(fakePort());

        return freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Dog Bed', price: '10.00', sku: 'DOG-BED-15KG' }],
            [1]
        ).then(([item]) => {
            expect(item.product.sku).toBe('DOG-BED-15KG');
        });
    });

    it('leaves sku absent when the product has none, rather than defaulting it', () => {
        registerTranslationPort(fakePort());

        return freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Dog Bed', price: '10.00' }],
            [1]
        ).then(([item]) => {
            expect(item.product.sku).toBeUndefined();
        });
    });

    /**
     * The category rides across as given; for `E` the reason is worded as the country words it
     * today and frozen with its Natura code and legal reference (BR-E-10), so the invoice prints
     * what the order froze, never today's rules.
     */
    it('freezes an exempt line with its reason key, wording, Natura code and reference', async () => {
        registerTranslationPort(fakePort());
        await seedStartingRules();

        const [item] = await freezeOrderLines(
            'en',
            [
                {
                    _id: new Types.ObjectId(),
                    title: 'Course',
                    price: '10.00',
                    taxClass: 'zero',
                    vatCategory: 'E',
                    vatExemptionReason: 'art_10'
                }
            ],
            [1]
        );

        expect(item.product).toMatchObject({
            taxRate: 0,
            taxClass: 'zero',
            vatCategory: 'E',
            vatExemptionReason: 'art_10',
            naturaCode: 'N4',
            legalReference: 'art. 10 DPR 633/72'
        });
        expect(item.product.exemptionText).toContain('art. 10');
    });

    it('freezes a zero-rated line without a reason, and a taxed line as S', async () => {
        registerTranslationPort(fakePort());

        const [zero, taxed] = await freezeOrderLines(
            'en',
            [
                {
                    _id: new Types.ObjectId(),
                    title: 'Zero',
                    price: '10.00',
                    taxClass: 'zero',
                    vatCategory: 'Z'
                },
                { _id: new Types.ObjectId(), title: 'Dog Bed', price: '10.00' }
            ],
            [1, 1]
        );

        expect(zero.product).toMatchObject({ vatCategory: 'Z', taxRate: 0 });
        expect(zero.product.vatExemptionReason).toBeUndefined();
        expect(taxed.product.vatCategory).toBe('S');
    });

    it('freezes the `taxClass` beside the rate, so the payment day can re-rate the line', () => {
        /**
         * The class is stored only: the wire's `OrderLineProduct` never shows it
         * (`orders/tests/integration/order-tax-fields.test.ts`).
         */
        registerTranslationPort(fakePort());

        return freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Book', price: '10.00', taxClass: 'reduced' }],
            [1]
        ).then(([item]) => {
            expect(item.product).toMatchObject({
                taxClass: 'reduced',
                taxRate: startingRate('reduced')
            });
        });
    });

    describe('a preorder line', () => {
        const day = 86_400_000;

        it('freezes the promised date and the preorder flag when the date is still ahead', () => {
            registerTranslationPort(fakePort());
            const releaseDate = new Date(Date.now() + 30 * day);

            return freezeOrderLines(
                'en',
                [{ _id: new Types.ObjectId(), title: 'Coming soon', price: '10.00', releaseDate }],
                [1]
            ).then(([item]) => {
                expect(item.product).toMatchObject({ preorder: true, releaseDate });
            });
        });

        it('freezes no flag for a product already released, or one that never had a date', () => {
            registerTranslationPort(fakePort());

            return freezeOrderLines(
                'en',
                [
                    {
                        _id: new Types.ObjectId(),
                        title: 'Released',
                        price: '10.00',
                        releaseDate: new Date(Date.now() - day)
                    },
                    { _id: new Types.ObjectId(), title: 'Ordinary', price: '10.00' }
                ],
                [1, 1]
            ).then((items) => {
                expect(items.map(({ product }) => product.preorder)).toEqual([
                    undefined,
                    undefined
                ]);
            });
        });
    });
});
