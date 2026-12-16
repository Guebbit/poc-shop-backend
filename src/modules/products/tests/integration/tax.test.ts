/**
 * @module
 * `resolveTaxRate` — every product resolves to SOME rate, this is the one place that decides
 * which: the shop's dated entry for the product's class, read today. The rates are the starting
 * values, seeded here as `tax-rules:bootstrap` writes them; a class with no entry in force is the
 * shop not having set it up, and is refused loudly rather than priced at zero.
 */
import { resolveTaxRate } from '../../tax';
import { setupTestDb } from '@tests/setup-test-db';
import { addRate, seedStartingRates, startingRate } from '@modules/tax-rules/tests/factories';
import { shopDayOf, startOfShopDay } from '@modules/shop';

setupTestDb();

/** The shop's midnight of a day `days` from today. */
const dayFromNow = (days: number): Date =>
    startOfShopDay(shopDayOf(new Date(Date.now() + days * 86_400_000)));

describe('resolveTaxRate', () => {
    beforeEach(seedStartingRates);

    it('resolves an absent tax class to the standard rate', async () => {
        expect(await resolveTaxRate(undefined)).toBe(startingRate('standard'));
    });

    it.each(['standard', 'reduced', 'second_reduced', 'super_reduced'] as const)(
        'resolves "%s" to its own entry',
        async (taxClass) => {
            expect(await resolveTaxRate(taxClass)).toBe(startingRate(taxClass));
        }
    );

    it('gives each rated class a different rate, so none is read as another', async () => {
        const rates = await Promise.all(
            (['standard', 'reduced', 'second_reduced', 'super_reduced'] as const).map((taxClass) =>
                resolveTaxRate(taxClass)
            )
        );

        expect(new Set(rates).size).toBe(4);
    });

    it('resolves "zero" to 0, with no entry of its own', async () => {
        expect(await resolveTaxRate('zero')).toBe(0);
    });

    it('takes a newer entry once its day has come, and ignores one that has not', async () => {
        await addRate({ taxClass: 'standard', rate: 0.25, validFrom: dayFromNow(0) });
        await addRate({ taxClass: 'standard', rate: 0.3, validFrom: dayFromNow(2) });

        expect(await resolveTaxRate('standard')).toBe(0.25);
    });
});

describe('resolveTaxRate with no rate in force', () => {
    it('refuses a class nobody has set up, rather than charging nothing', async () => {
        await expect(resolveTaxRate('standard')).rejects.toThrow(/No VAT rate is in force/);
    });

    it('refuses a class whose only entry starts later', async () => {
        await addRate({ taxClass: 'reduced', rate: 0.1, validFrom: dayFromNow(3) });

        await expect(resolveTaxRate('reduced')).rejects.toThrow(/No VAT rate is in force/);
    });
});
