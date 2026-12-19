---
source: src/modules/tax-rules/defaults.ts
source_sha256: 11a8ac8974bd528f310ff982e2330ffec83d95d4f9a53a29338346373bd09504
context_sha256: 310d7633c08e8055bbec772d2f29a979e19eb1c45581c7c4adc3f31d669633c7
generated_at: 2026-12-19T12:18:16.675717+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/defaults.ts

## Purpose
Loads `defaults.countries.yaml` (next to this file) once at module load, validates it with Zod, and exposes each country's starting tax entries. It is read by `tax-rules:bootstrap` and by tests that need a rate without a database.

## Key elements
- `CountryDefaults` (type export): inferred from the country schema. Each country has three lists:
  - `rates`: `taxClass` (must be in `vatRules.ratedClasses`), `rate` (number, 0 ≤ rate < 1), `validFrom`.
  - `exemptionReasons`: `key` (matches `/^[\d_a-z]+$/`), optional `vatex`, `text`, `naturaCode`, `legalReference`, `validFrom`.
  - `countrySettings`: `allowedCategories` (at least one, from `vatRules.categories`), optional `stamp` (`threshold`, `amount`, and at least one `naturaCodes` entry), `validFrom`.
- `defaultsFor(country)` (export): takes an ISO 3166 alpha-2 code and returns that country's `CountryDefaults`. It returns `undefined` if the file doesn't start that country. It uses `Object.hasOwn`, so inherited keys don't match.
- Private `defaults`: the parsed and validated record, keyed by a two-letter uppercase code (`/^[A-Z]{2}$/`).
- Private schemas:
  - `daySchema` accepts an ISO date string or a date object, and normalises both to `YYYY-MM-DD`.
  - `amountSchema` accepts money text such as `"12.50"`.
  - `countryDefaultsSchema` is built from `z.strictObject`, so unknown keys are rejected.

## Relationships
- `src/modules/tax-rules/services/bootstrap.ts` is a reader of these defaults. The module header names `tax-rules:bootstrap` as a consumer.
- `src/modules/tax-rules/tests/integration/bootstrap.test.ts` is a related test neighbour for the bootstrap path.
- `src/modules/tax-rules/tests/factories.ts` is a related test neighbour. The header says tests use these values to get a rate without a database.

## Notes
- Parsing and validation run on import and read the YAML synchronously via `__dirname`. A malformed YAML file or a schema violation throws when the module is first loaded.
- The YAML parser reads unquoted dates as date objects, which is why `daySchema` accepts both forms.
- `rate` is a fraction, not a percentage. It must be below 1.
- Money amounts are strings, not numbers.
- The allowed tax classes and categories come from `./vat.generated` (`vatRules`).
- Design notes are in `docs/modules/tax-rules.md#starting-values`.
