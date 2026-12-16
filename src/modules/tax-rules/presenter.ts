/**
 * @module
 * In any module: the one place a stored row becomes the wire shape openapi.yaml declares.
 * Here: an entry's start day goes out as a day on the shop's calendar and its instants as text.
 *
 * @see docs/understand/layers.md#layer-stack-inside-one-module
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import type { CountrySetting, ExemptionReason, TaxRate } from '@types';
import { shopDayOf } from '@modules/shop';
import type { CountrySettingRow, ExemptionReasonRow, TaxRateRow } from './model';

/**
 * A VAT rate row as the contract's TaxRate.
 * @param row - the stored row
 */
export const presentTaxRate = (row: TaxRateRow): TaxRate => ({
    ...row,
    validFrom: shopDayOf(row.validFrom),
    createdAt: row.createdAt.toISOString()
});

/**
 * An exemption-reason row as the contract's ExemptionReason.
 * @param row - the stored row
 */
export const presentExemptionReason = (row: ExemptionReasonRow): ExemptionReason => ({
    ...row,
    validFrom: shopDayOf(row.validFrom),
    createdAt: row.createdAt.toISOString()
});

/**
 * A country-setting row as the contract's CountrySetting.
 * @param row - the stored row
 */
export const presentCountrySetting = (row: CountrySettingRow): CountrySetting => ({
    ...row,
    validFrom: shopDayOf(row.validFrom),
    createdAt: row.createdAt.toISOString()
});
