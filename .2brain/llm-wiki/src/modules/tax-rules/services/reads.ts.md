---
source: src/modules/tax-rules/services/reads.ts
source_sha256: a5817403f9f8198457e4d5b8a6b836bdaf0e679c8b6f40ef406b410585403422
context_sha256: 00389f543f2922155374c735e021e8836cf87e0a3b83342ab752d316c326fb6d
generated_at: 2026-12-19T12:20:34.979921+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/services/reads.ts

## Purpose
Holds the two read queries the rest of the app uses against the tax-rules module. One returns the rate charged for a tax class on a given day. The other returns the country's rules on a given day. Both are computed from the stored entries on each call, and nothing is cached. An entry added now is therefore in force as soon as its start day arrives.

## Key elements
- **`VatClass`** (type): a rated class from `vatRules.ratedClasses`, or `vatRules.zeroClass`. Both come from the generated `../vat.generated` file.
- **`CountryRules`** (interface): the result of a country-rules lookup. Its fields are:
  - `allowedCategories`: the `VatCategory[]` a product may carry. It is empty when no setting is in force.
  - `stamp?`: an optional `StampRule`. It is absent where stamp duty does not apply.
  - `exemptionReasons`: `ExemptionReasonRow[]`, one per key.
- **`rateFor(taxClass, at)`**: resolves to a decimal rate (0.22 means 22 %). It behaves as follows:
  - For the zero class it resolves to `0` without querying the repository.
  - Otherwise it takes the `rate` of `taxRateRepository.newestOf(taxClass, at)`.
  - It resolves to `undefined` when no entry of that class is in force.
- **`countryRulesAt(at)`**: fetches the newest country setting (`countrySettingRepository.newest`) and the exemption reasons started by `at` (`exemptionReasonRepository.startedBy`) in parallel. It then builds a `CountryRules` object:
  - `allowedCategories` falls back to `[]` when there is no setting.
  - `stamp` is included only when the setting has one.
  - Exemption reasons are deduplicated by `key`.

## Relationships
- **`src/modules/tax-rules/repository.ts`**: the source of all data, through `taxRateRepository`, `countrySettingRepository` and `exemptionReasonRepository`.
- **`src/modules/tax-rules/model.ts`**: supplies the `ExemptionReasonRow` type.
- **`src/types/index.ts`** (imported as `@types`): supplies the `StampRule` and `VatCategory` types.
- **`src/modules/tax-rules/services/index.ts`**: a graph neighbor in the same `services/` folder. This file does not import it.
- **`src/modules/tax-rules/tests/factories.ts`** and **`src/modules/tax-rules/tests/integration/country-rules.test.ts`**: test-side neighbors. This file does not import them.

## Notes
- `countryRulesAt` assumes `startedBy` returns exemption reasons newest first. It keeps the first entry it meets for each key, so a different order would pick older entries.
- `at` is an instant (`Date`), but the docs describe the semantics per day. How an instant maps to a day is decided in the repository layer, not in this file.
- The module doc points to `docs/modules/tax-rules.md#what-is-in-force-on-a-day` for the "in force" rules.
