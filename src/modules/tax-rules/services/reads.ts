/**
 * @module
 * The reads the rest of the app asks of this module: the rate a class is charged on a day, and the
 * country's rules on a day. Pure over the stored entries: nothing here is cached, so an entry
 * added now is in force the moment its day starts.
 *
 * @see docs/modules/tax-rules.md#what-is-in-force-on-a-day
 */

import type { GoodwillVatWindow, StampRule, VatCategory } from '@types';
import {
    countrySettingRepository,
    exemptionReasonRepository,
    taxRateRepository
} from '../repository';
import type { ExemptionReasonRow } from '../model';
import { shopDayOf } from '@modules/shop';
import { vatRules } from '../vat.generated';

/** A tax class a product may carry: a rated one, or the zero class. */
export type VatClass = (typeof vatRules.ratedClasses)[number] | typeof vatRules.zeroClass;

/** What a country's rules say on one day. */
export interface CountryRules {
    /** The VAT categories a product may carry. Empty when no setting is in force. */
    allowedCategories: VatCategory[];
    /** The stamp-duty rule; absent where it does not apply. */
    stamp?: StampRule;
    /** How long a goodwill refund still carries its VAT back; absent where there is no window. */
    goodwillVatWindow?: GoodwillVatWindow;
    /** The exemption reasons in force, one per key. */
    exemptionReasons: ExemptionReasonRow[];
}

/**
 * The decimal rate a class is charged on a day.
 * @param taxClass - the product's class
 * @param at - the instant asked about
 * @returns the rate (0.22 for 22 %); 0 for the zero class; `undefined` when no entry of the class is in force
 */
export const rateFor = (taxClass: VatClass, at: Date): Promise<number | undefined> =>
    taxClass === vatRules.zeroClass
        ? Promise.resolve(0)
        : taxRateRepository.newestOf(taxClass, at).then((row) => row?.rate);

/**
 * The day (a shop day, `YYYY-MM-DD`) the entry in force for a class on a day started.
 * @param taxClass - the class, `zero` having no entry
 * @param at - the instant asked about
 * @returns the start day of that entry; `undefined` for the zero class or a class with none in force
 */
export const rateStartedOn = (taxClass: VatClass, at: Date): Promise<string | undefined> =>
    taxClass === vatRules.zeroClass
        ? Promise.resolve(undefined)
        : taxRateRepository
              .newestOf(taxClass, at)
              .then((row) => (row === undefined ? undefined : shopDayOf(row.validFrom)));

/**
 * The day (a shop day, `YYYY-MM-DD`) a rate class first has an entry.
 * @param taxClass - the class, `zero` having none
 * @returns the day of its first entry; `undefined` for the zero class or a class with none
 */
export const firstRateDay = (taxClass: VatClass): Promise<string | undefined> =>
    taxClass === vatRules.zeroClass
        ? Promise.resolve(undefined)
        : taxRateRepository
              .firstStartOf(taxClass)
              .then((start) => (start === undefined ? undefined : shopDayOf(start)));

/**
 * The day (a shop day, `YYYY-MM-DD`) an exemption reason key first has an entry.
 * @param key - the reason's key as the country's list names it
 * @returns the day of its first entry; `undefined` when there is none
 */
export const firstReasonDay = (key: string): Promise<string | undefined> =>
    exemptionReasonRepository
        .firstStartOf(key)
        .then((start) => (start === undefined ? undefined : shopDayOf(start)));

/**
 * The country's rules on a day: the newest setting started by then, and of each exemption reason
 * the newest entry started by then.
 * @param at - the instant asked about
 */
export const countryRulesAt = (at: Date): Promise<CountryRules> =>
    Promise.all([
        countrySettingRepository.newest(at),
        exemptionReasonRepository.startedBy(at)
    ]).then(([setting, reasons]) => {
        // Newest first: the first entry met for a key is the one in force.
        const winners = new Map<string, ExemptionReasonRow>();
        for (const reason of reasons) if (!winners.has(reason.key)) winners.set(reason.key, reason);
        return {
            allowedCategories: setting?.allowedCategories ?? [],
            ...(setting?.stamp ? { stamp: setting.stamp } : {}),
            ...(setting?.goodwillVatWindow ? { goodwillVatWindow: setting.goodwillVatWindow } : {}),
            exemptionReasons: [...winners.values()]
        };
    });

/**
 * Whether a country is a member state of the European Union, by the list in `shared/rules/vat.yaml`.
 * @param country - an ISO 3166-1 alpha-2 code
 */
export const isEuMember = (country: string): boolean =>
    vatRules.euMembers.some((member) => member === country);
