/**
 * @module
 * In any module: the Mongoose schemas, one collection each, and the row types the repository
 * answers. Here: the three kinds of dated, add-only entry. Every entry carries who added it and
 * when; none is ever updated, so there is no `updatedAt`. What makes two entries "the same" (the
 * newest wins): a rate is `taxClass` + `validFrom`, an exemption reason is `key` + `validFrom`, a
 * country setting is `validFrom`.
 *
 * A date field holds the shop's midnight of that day (an instant); the wire says `YYYY-MM-DD`,
 * which the presenter writes.
 *
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import { model, Schema } from 'mongoose';
import type { Document, Model } from 'mongoose';
import type { CountrySetting, ExemptionReason, TaxRate } from '@types';
import { applySerialization } from '@infrastructure/persistence/serialize';

/** What every entry carries, whatever its kind. */
interface EntryStamp {
    /** The shop's midnight of the first day the entry applies. */
    validFrom: Date;
    /** When it was added. */
    createdAt: Date;
    /** The user id of who added it, or `system` for the starting values. */
    createdBy: string;
}

/** A stored entry as a repository search answers it: the wire shape, dates still instants. */
type Row<TWire> = Omit<TWire, 'validFrom' | 'createdAt'> & EntryStamp;

/** A VAT rate row. */
export type TaxRateRow = Row<TaxRate>;

/** A stored exemption reason: the wire shape, dates still instants. */
export type ExemptionReasonRow = Row<ExemptionReason>;

/** A country-setting row. */
export type CountrySettingRow = Row<CountrySetting>;

/** The stored document of a row: its wire fields without `id`, plus Mongoose's. */
type Stored<TRow> = Omit<TRow, 'id'> & Document;

/** Mongoose document type of a VAT rate. */
export type TaxRateDocument = Stored<TaxRateRow>;

/** Mongoose document type of an exemption reason. */
export type ExemptionReasonDocument = Stored<ExemptionReasonRow>;

/** Mongoose document type of a country setting. */
export type CountrySettingDocument = Stored<CountrySettingRow>;

/** The three fields every entry has, as schema paths. */
const stamp = {
    validFrom: { type: Date, required: true },
    createdAt: { type: Date, required: true },
    createdBy: { type: String, required: true, maxlength: 64 }
} as const;

/** What one of the three collections' lists read: newest start day first, then newest entry. */
export const NEWEST_FIRST = { validFrom: -1, createdAt: -1, _id: -1 } as const;

/** The VAT rate entries. */
export const taxRateSchema = new Schema<TaxRateDocument, Model<TaxRateDocument>>({
    taxClass: { type: String, required: true },
    rate: { type: Number, required: true, min: 0, max: 1 },
    ...stamp
});

/** `rateFor`: the newest entry of a class started on or before a day. */
taxRateSchema.index({ taxClass: 1, ...NEWEST_FIRST });

/** The exemption-reason entries. */
export const exemptionReasonSchema = new Schema<
    ExemptionReasonDocument,
    Model<ExemptionReasonDocument>
>({
    key: { type: String, required: true, maxlength: 64 },
    vatex: { type: String, maxlength: 32 },
    text: { type: String, required: true, maxlength: 500 },
    naturaCode: { type: String, required: true, maxlength: 16 },
    legalReference: { type: String, required: true, maxlength: 500 },
    ...stamp
});

exemptionReasonSchema.index({ key: 1, ...NEWEST_FIRST });

/** The stamp-duty rule inside a country setting. */
const stampRuleSchema = new Schema(
    {
        threshold: { type: String, required: true },
        amount: { type: String, required: true },
        naturaCodes: { type: [String], required: true }
    },
    { _id: false }
);

/** How long after the sale a goodwill refund still carries its VAT back, inside a country setting. */
const goodwillVatWindowSchema = new Schema(
    { months: { type: Number, required: true, min: 1 } },
    { _id: false }
);

/** The country-setting entries. */
export const countrySettingSchema = new Schema<
    CountrySettingDocument,
    Model<CountrySettingDocument>
>({
    allowedCategories: { type: [String], required: true },
    stamp: { type: stampRuleSchema },
    goodwillVatWindow: { type: goodwillVatWindowSchema },
    ...stamp
});

countrySettingSchema.index(NEWEST_FIRST);

/** Normalizes a serialized entry (`_id` to `id`, `__v` dropped), for lean results too. */
export const applyTaxRateTransform = applySerialization(taxRateSchema);

/** As {@link applyTaxRateTransform}, for exemption reasons. */
export const applyExemptionReasonTransform = applySerialization(exemptionReasonSchema);

/** As {@link applyTaxRateTransform}, for country settings. */
export const applyCountrySettingTransform = applySerialization(countrySettingSchema);

/** The VAT rate model. */
export const taxRateModel = model<TaxRateDocument>('TaxRate', taxRateSchema);

/** Collection of the exemption reasons, one document per dated entry. */
export const exemptionReasonModel = model<ExemptionReasonDocument>(
    'ExemptionReason',
    exemptionReasonSchema
);

/** Collection of the country settings, one document per dated entry. */
export const countrySettingModel = model<CountrySettingDocument>(
    'CountrySetting',
    countrySettingSchema
);
