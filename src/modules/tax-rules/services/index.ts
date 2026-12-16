/**
 * @module
 * In any module: the service layer, the one door; the object is what controllers call and what the
 * barrel publishes. Here: add and list each kind of entry, the two reads the app asks, and the
 * starting values.
 *
 * @see docs/understand/layers.md#when-service-ts-becomes-services
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import { bootstrap } from './bootstrap';
import {
    addCountrySetting,
    addExemptionReason,
    addTaxRate,
    listCountrySettings,
    listExemptionReasons,
    listTaxRates
} from './entries';
import { countryRulesAt, rateFor } from './reads';

export type { VatClass, CountryRules } from './reads';
export type { BootstrapReport } from './bootstrap';

/** The service's public surface - controllers call through this, never the bare functions. */
export const taxRulesService = {
    addTaxRate,
    listTaxRates,
    addExemptionReason,
    listExemptionReasons,
    addCountrySetting,
    listCountrySettings,
    rateFor,
    countryRulesAt,
    bootstrap
};
