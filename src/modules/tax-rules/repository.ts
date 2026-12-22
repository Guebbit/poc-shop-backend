/**
 * @module
 * In any module: the only door to the collection. Here: three append-only ledgers, typed through
 * `AppendOnlyLedger` so an update or a delete is a compile error, plus the reads each kind needs.
 * Nothing outside the module imports it; the service is the door.
 *
 * @see docs/understand/layers.md#layer-stack-inside-one-module
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import {
    createRepository,
    type AppendOnlyLedger
} from '@infrastructure/persistence/create-repository';
import {
    applyCountrySettingTransform,
    applyExemptionReasonTransform,
    applyTaxRateTransform,
    countrySettingModel,
    exemptionReasonModel,
    NEWEST_FIRST,
    taxRateModel
} from './model';
import type {
    CountrySettingDocument,
    CountrySettingRow,
    ExemptionReasonDocument,
    ExemptionReasonRow,
    TaxRateDocument,
    TaxRateRow
} from './model';

/** The VAT rate entries. */
export const taxRateRepository: AppendOnlyLedger<TaxRateDocument, TaxRateRow> & {
    /** Whether no rate was ever added. */
    isEmpty: () => Promise<boolean>;
    /** The newest entry of one class started on or before `at`, or none. */
    newestOf: (taxClass: TaxRateRow['taxClass'], at: Date) => Promise<TaxRateRow | undefined>;
    /** The start day of the class's first entry, or none when it has no entry. */
    firstStartOf: (taxClass: TaxRateRow['taxClass']) => Promise<Date | undefined>;
} = (() => {
    const base = createRepository<TaxRateDocument, TaxRateRow>(taxRateModel, {
        transform: applyTaxRateTransform
    });
    return {
        create: base.create,
        search: base.search,
        isEmpty: () => taxRateModel.exists({}).then((found) => found === null),
        newestOf: (taxClass, at) =>
            taxRateModel
                .findOne({ taxClass, validFrom: { $lte: at } })
                .sort(NEWEST_FIRST)
                .lean()
                .exec()
                .then((row) => base.normalize(row ? [row] : []).at(0)),
        firstStartOf: (taxClass) =>
            taxRateModel
                .findOne({ taxClass })
                .sort({ validFrom: 1 })
                .lean()
                .exec()
                .then((row) => row?.validFrom)
    };
})();

/** The exemption-reason entries. */
export const exemptionReasonRepository: AppendOnlyLedger<
    ExemptionReasonDocument,
    ExemptionReasonRow
> & {
    /** Whether no reason was ever added. */
    isEmpty: () => Promise<boolean>;
    /** Every entry started on or before `at`, newest first: the caller keeps the first of each key. */
    startedBy: (at: Date) => Promise<ExemptionReasonRow[]>;
    /** The start day of the key's first entry, or none when it has no entry. */
    firstStartOf: (key: string) => Promise<Date | undefined>;
} = (() => {
    const base = createRepository<ExemptionReasonDocument, ExemptionReasonRow>(
        exemptionReasonModel,
        { transform: applyExemptionReasonTransform }
    );
    return {
        create: base.create,
        search: base.search,
        isEmpty: () => exemptionReasonModel.exists({}).then((found) => found === null),
        startedBy: (at) =>
            exemptionReasonModel
                .find({ validFrom: { $lte: at } })
                .sort(NEWEST_FIRST)
                .lean()
                .exec()
                .then((rows) => base.normalize(rows)),
        firstStartOf: (key) =>
            exemptionReasonModel
                .findOne({ key })
                .sort({ validFrom: 1 })
                .lean()
                .exec()
                .then((row) => row?.validFrom)
    };
})();

/** The country-setting entries. */
export const countrySettingRepository: AppendOnlyLedger<
    CountrySettingDocument,
    CountrySettingRow
> & {
    /** Whether no setting was ever added. */
    isEmpty: () => Promise<boolean>;
    /** The newest entry started on or before `at`, or none. */
    newest: (at: Date) => Promise<CountrySettingRow | undefined>;
} = (() => {
    const base = createRepository<CountrySettingDocument, CountrySettingRow>(countrySettingModel, {
        transform: applyCountrySettingTransform
    });
    return {
        create: base.create,
        search: base.search,
        isEmpty: () => countrySettingModel.exists({}).then((found) => found === null),
        newest: (at) =>
            countrySettingModel
                .findOne({ validFrom: { $lte: at } })
                .sort(NEWEST_FIRST)
                .lean()
                .exec()
                .then((row) => base.normalize(row ? [row] : []).at(0))
    };
})();
