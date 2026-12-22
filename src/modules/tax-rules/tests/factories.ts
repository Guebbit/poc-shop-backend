/**
 * @module
 * How the tax rates are built for a test. Reachable at `@modules/tax-rules/tests/factories` and never
 * from the barrel: it writes past the rules a service enforces (a start day in the past).
 *
 * `setupTestDb` wipes every collection before each test, so a flow that places an order seeds the
 * starting rates itself: `checkoutAs` and `journey-orders` do, and a test that places an order
 * another way calls {@link seedStartingRates}. A test that builds a line without checking out
 * (`orders/tests/factories`) reads {@link startingRate}: the same file, no database.
 */

import { shopCountry, shopDayOf, startOfShopDay } from '@modules/shop';
import { defaultsFor } from '../defaults';
import { taxRulesService } from '../services';
import {
    countrySettingRepository,
    exemptionReasonRepository,
    taxRateRepository
} from '../repository';
import { taxRateModel, type TaxRateDocument } from '../model';
import type { VatClass } from '../services';

/**
 * A day on the shop's calendar, counted from today: `YYYY-MM-DD`, the spelling the contract uses.
 * Counted from noon UTC of today's shop day, so a 23- or 25-hour day never lands on the wrong date.
 * @param days - how many days from today; negative for the past
 */
export const dayFromToday = (days: number): string =>
    new Date(Date.parse(`${shopDayOf(new Date())}T12:00:00Z`) + days * 86_400_000)
        .toISOString()
        .slice(0, 10);

/**
 * The starting rate of a class, from the defaults file for the shop's country.
 * @param taxClass - a rated class
 * @returns the decimal rate (0.22 for 22 %)
 * @throws {Error} when the file starts no such rate
 */
export const startingRate = (taxClass: VatClass): number => {
    const rate =
        taxClass === 'zero'
            ? 0
            : defaultsFor(shopCountry())?.rates.find((entry) => entry.taxClass === taxClass)?.rate;
    if (rate === undefined) throw new Error(`No starting rate for "${taxClass}"`);
    return rate;
};

/**
 * Write the starting rates when none exist, with no audit row: what a flow that places an order
 * needs. Safe to call again; it adds nothing the second time.
 * @returns when the rates are in place
 */
export const seedStartingRates = (): Promise<void> =>
    taxRateRepository.isEmpty().then((empty) => {
        if (!empty) return;
        const rates = defaultsFor(shopCountry())?.rates ?? [];
        return Promise.all(
            rates.map((entry) =>
                taxRateRepository.create({
                    taxClass: entry.taxClass,
                    rate: entry.rate,
                    validFrom: startOfShopDay(entry.validFrom),
                    createdAt: new Date(),
                    createdBy: 'system'
                })
            )
        ).then(() => undefined);
    });

/**
 * Write the starting exemption reasons and country rule (stamp rule, goodwill window) when none
 * exist, as `tax-rules:bootstrap` writes them. {@link seedStartingRates} leaves them out, so a
 * flow that needs an exempt line's reason, or the country's stamp rule, calls this too.
 * @returns when they are in place
 */
export const seedStartingRules = (): Promise<void> =>
    taxRulesService.bootstrap(shopCountry()).then(() => undefined);

/**
 * A starting exemption reason of the shop's country, as `tax-rules:bootstrap` stores it.
 * @param key - the reason's key, e.g. `art_10`
 * @returns the reason, or `undefined` when the country starts none by that key
 */
export const startingReason = (key: string) =>
    defaultsFor(shopCountry())?.exemptionReasons.find((entry) => entry.key === key);

/** What a test may state of a rate entry; the rest takes a default. */
export interface RateOverrides {
    /** The class the entry is for. */
    taxClass: Exclude<VatClass, 'zero'>;
    /** The decimal rate. */
    rate: number;
    /** The first day it applies, as the shop's midnight; the start of today by default. */
    validFrom?: Date;
    /** When it was added; now by default. A test pins it to order two entries of one day. */
    createdAt?: Date;
}

/**
 * Write one rate entry straight to the collection: no audit row, and a start day in the past is
 * allowed, as the starting values are.
 * @param overrides - the entry
 * @returns the stored document
 */
export const addRate = ({
    taxClass,
    rate,
    validFrom,
    createdAt
}: RateOverrides): Promise<TaxRateDocument> =>
    taxRateRepository.create({
        taxClass,
        rate,
        validFrom: validFrom ?? startOfShopDay(shopDayOf(new Date())),
        createdAt: createdAt ?? new Date(),
        createdBy: 'system'
    });

/**
 * Remove every rate of a class, so a test can build its own history for it.
 * @param taxClass - the class to clear
 */
export const clearRates = (taxClass: RateOverrides['taxClass']): Promise<void> =>
    taxRateModel.deleteMany({ taxClass }).then(() => undefined);

/**
 * Let the country's products carry these VAT categories from today on, as a newer country-setting
 * entry (it replaces the starting entry whole, stamp rule included).
 * @param allowedCategories - the categories a product may carry
 * @returns when the entry is stored
 */
export const allowCategories = (
    allowedCategories: Parameters<typeof countrySettingRepository.create>[0]['allowedCategories']
): Promise<void> =>
    countrySettingRepository
        .create({
            allowedCategories,
            validFrom: startOfShopDay(shopDayOf(new Date())),
            createdAt: new Date(),
            createdBy: 'system'
        })
        .then(() => undefined);

/**
 * Add an exemption reason, in force from today unless told otherwise: one the starting values do not
 * carry, so a test can give a line the Natura code it needs.
 * @param reason - the reason's key, the Natura code it prints and, optionally, its first day
 * @returns when the entry is stored
 */
export const addExemptionReason = ({
    key,
    naturaCode,
    validFrom
}: {
    key: string;
    naturaCode: string;
    validFrom?: Date;
}): Promise<void> =>
    exemptionReasonRepository
        .create({
            key,
            text: `Reason ${key}`,
            naturaCode,
            legalReference: `Law of ${key}`,
            validFrom: validFrom ?? startOfShopDay(shopDayOf(new Date())),
            createdAt: new Date(),
            createdBy: 'system'
        })
        .then(() => undefined);
