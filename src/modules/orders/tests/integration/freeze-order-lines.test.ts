/**
 * `freezeOrderLines` — the order lines an order freezes at checkout, from a catalogue row and a
 * quantity. Needs the database: each line's VAT rate is the shop's dated entry for its tax class
 * (`tax-rules`), seeded here from the starting rates.
 */

import { Types } from 'mongoose';
import { registerTranslationPort, type TranslationPort } from '@kernel/translation';
import { freezeOrderLines } from '../../services/snapshot';
import { setupTestDb } from '@tests/setup-test-db';
import { seedStartingRates, startingRate } from '@modules/tax-rules/tests/factories';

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
     * Unlike `taxClass` (resolved into `taxRate`, then dropped), `rateType` has no resolved
     * form — an invoice needs the actual reason code, not a decimal, so it rides across as-is.
     */
    it('freezes the product’s rateType onto the line, same as sku/weight — unlike taxClass', () => {
        registerTranslationPort(fakePort());

        return freezeOrderLines(
            'en',
            [
                {
                    _id: new Types.ObjectId(),
                    title: 'Book',
                    price: '10.00',
                    taxClass: 'zero',
                    rateType: 'exempt'
                }
            ],
            [1]
        ).then(([item]) => {
            expect(item.product.rateType).toBe('exempt');
        });
    });

    it('leaves rateType absent when the product has none, rather than defaulting it', () => {
        registerTranslationPort(fakePort());

        return freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Dog Bed', price: '10.00' }],
            [1]
        ).then(([item]) => {
            expect(item.product.rateType).toBeUndefined();
        });
    });

    it('never carries `taxClass` on the frozen line — only the resolved rate', () => {
        /**
         * The type-level guarantee (`FrozenOrderLineProduct` omits it) restated at runtime: an
         * order line must not even be able to hold the class it came from.
         */
        registerTranslationPort(fakePort());

        return freezeOrderLines(
            'en',
            [{ _id: new Types.ObjectId(), title: 'Book', price: '10.00', taxClass: 'reduced' }],
            [1]
        ).then(([item]) => {
            expect(item.product).not.toHaveProperty('taxClass');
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
