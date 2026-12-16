/**
 * @module
 * The starting values: each kind is written from the country's defaults only while it holds no
 * entry at all, audited as the system actor. Run again, it adds nothing: a kind that has any entry
 * is the staff's from then on.
 *
 * @see docs/modules/tax-rules.md#starting-values
 */

import { systemCallerContext } from '@kernel/permissions';
import { defaultsFor } from '../defaults';
import {
    countrySettingRepository,
    exemptionReasonRepository,
    taxRateRepository
} from '../repository';
import { insertCountrySetting, insertExemptionReason, insertTaxRate } from './entries';

/** What one run did. */
export interface BootstrapReport {
    /** Whether the file starts this country at all. */
    known: boolean;
    /** Entries written, per kind. */
    written: { rates: number; exemptionReasons: number; countrySettings: number };
}

/**
 * Write one kind's defaults when the kind is empty.
 * @param isEmpty - whether the kind holds nothing
 * @param entries - the country's defaults for this kind
 * @param insert - writes one of them
 * @returns how many were written
 */
const seedKind = <TEntry>(
    isEmpty: () => Promise<boolean>,
    entries: readonly TEntry[],
    insert: (entry: TEntry) => Promise<unknown>
): Promise<number> =>
    isEmpty().then((empty) =>
        empty ? Promise.all(entries.map((entry) => insert(entry))).then(() => entries.length) : 0
    );

/**
 * Seed every empty kind from a country's defaults.
 * @param country - the shop's country, ISO 3166 alpha-2
 * @returns what was written
 */
export const bootstrap = (country: string): Promise<BootstrapReport> => {
    const defaults = defaultsFor(country);
    if (!defaults)
        return Promise.resolve({
            known: false,
            written: { rates: 0, exemptionReasons: 0, countrySettings: 0 }
        });
    const context = systemCallerContext('TaxRule');
    return Promise.all([
        seedKind(taxRateRepository.isEmpty, defaults.rates, (entry) =>
            insertTaxRate(entry, context)
        ),
        seedKind(exemptionReasonRepository.isEmpty, defaults.exemptionReasons, (entry) =>
            insertExemptionReason(entry, context)
        ),
        seedKind(countrySettingRepository.isEmpty, defaults.countrySettings, (entry) =>
            insertCountrySetting(entry, context)
        )
    ]).then(([rates, exemptionReasons, countrySettings]) => ({
        known: true,
        written: { rates, exemptionReasons, countrySettings }
    }));
};
