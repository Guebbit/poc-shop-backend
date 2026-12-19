---
source: src/modules/tax-rules/model.ts
source_sha256: 1dc5e73a331b55ae21eb8a5aaaf6b510c1102fe815ea356b4cb3c78d7dba5ed6
context_sha256: 8b36acc6829dc064d3d951e7f50bba911391f7c7046735ff0a53fb302a7d6944
generated_at: 2026-12-19T12:18:37.530296+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/model.ts

## Purpose
Defines the Mongoose schemas, row/document types and models for the tax-rules module's three kinds of dated, add-only entries: VAT rates, exemption reasons and country settings. Every entry records who added it (`createdBy`) and when (`createdAt`). Entries are never updated, so there is no `updatedAt`. Dates are stored as the shop's midnight instant. The wire format `YYYY-MM-DD` is produced by the presenter.

## Key elements
- **`TaxRateRow`, `ExemptionReasonRow`, `CountrySettingRow`**: the wire types from `@types` with `validFrom` and `createdAt` replaced by `Date` instants, plus `createdBy`. These are what repository searches return.
- **`TaxRateDocument`, `ExemptionReasonDocument`, `CountrySettingDocument`**: the row types without `id`, combined with Mongoose's `Document`.
- **`taxRateSchema`**: `taxClass`, `rate` (number, 0 to 1) and the shared stamp fields. It has an index on `taxClass` plus `NEWEST_FIRST`, commented as serving `rateFor` (the newest entry of a class on or before a day).
- **`exemptionReasonSchema`**: `key`, optional `vatex`, `text`, `naturaCode`, `legalReference` (with max lengths) and the stamp. It is indexed on `key` plus `NEWEST_FIRST`.
- **`countrySettingSchema`**: `allowedCategories`, an optional embedded stamp-duty rule (`threshold`, `amount`, `naturaCodes`, with no `_id`) and the stamp. It is indexed on `NEWEST_FIRST` alone.
- **`NEWEST_FIRST`**: the sort and index key `{ validFrom: -1, createdAt: -1, _id: -1 }`.
- **`applyTaxRateTransform`, `applyExemptionReasonTransform`, `applyCountrySettingTransform`**: apply `applySerialization` to each schema, so `_id` becomes `id` and `__v` is dropped, including for lean results.
- **`taxRateModel`, `exemptionReasonModel`, `countrySettingModel`**: the registered models `TaxRate`, `ExemptionReason` and `CountrySetting`.

## Relationships
- Imports `applySerialization` from `src/infrastructure/persistence/serialize.ts`.
- Imports the `TaxRate`, `ExemptionReason` and `CountrySetting` wire types from `src/types/index.ts` (`@types`).
- The file's docs say the presenter writes the `YYYY-MM-DD` wire dates, so `presenter.ts` is where instants become wire dates.
- The module doc says the repository answers the row types defined here, which makes `repository.ts` the likely consumer of the models and rows.

## Notes
- Entry identity ("the newest wins") depends on the kind:
  - a rate is `taxClass` + `validFrom`;
  - an exemption reason is `key` + `validFrom`;
  - a country setting is `validFrom` alone.
- `createdBy` is a user id, or `system` for the starting values (max length 64).
- The schema field named `stamp` on country settings (the stamp-duty rule) is separate from the internal `stamp` constant holding the shared entry fields. The names are easy to confuse.
- The module header points to `docs/modules/tax-rules.md#the-pipeline`.
