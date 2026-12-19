---
source: src/modules/tax-rules/services/index.ts
source_sha256: a88bbba7a2d58a7457a53722fdee0fbfd09d05f63279140105f64794c962bb87
context_sha256: 1125f16ae485d0657fead0a3e3903b432c662761c2e86750b78d36032574b004
generated_at: 2026-12-19T12:20:22.560020+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/services/index.ts

## Purpose
Service-layer barrel for the tax-rules module. It assembles the module's functions into a single `taxRulesService` object, which is the one entry point controllers and other modules call. It also re-exports a few types.

## Key elements
- `taxRulesService`: object exposing these members:
  - Entry management (from `./entries`): `addTaxRate`, `listTaxRates`, `addExemptionReason`, `listExemptionReasons`, `addCountrySetting`, `listCountrySettings`.
  - Reads (from `./reads`): `rateFor`, `countryRulesAt`.
  - Starting values (from `./bootstrap`): `bootstrap`.
- Type re-exports: `VatClass` and `CountryRules` (from `./reads`), and `BootstrapReport` (from `./bootstrap`).

## Relationships
- Imports from the sibling files `entries.ts`, `reads.ts` and `bootstrap.ts`. This file only composes them and holds no logic of its own.
- The tax-rules controllers (`get-country-settings`, `get-exemption-reasons`, `get-tax-rates`, `post-country-setting`, `post-exemption-reason`, `post-tax-rate`) are the intended callers of the add/list functions through this object.
- `src/modules/tax-rules/index.ts` is the module barrel. Per the file's doc comment, the service object is what that barrel publishes.
- `src/modules/tax-rules/scripts/bootstrap-tax-rules.ts` and `scenarios/tax-rules.ts` are likely callers of `bootstrap` and the other service members. `src/modules/orders/services/place.ts`, `src/modules/products/tax.ts` and the cart integration test `checkout-tax-rate-missing.test.ts` are neighbors that likely use the read functions `rateFor` and `countryRulesAt`. The file itself doesn't show these usages.

## Notes
- The doc comment says controllers should call through `taxRulesService` and never the bare functions.
- Anything new that should be public needs to be added to this object. It also needs a type re-export if consumers need its types.
- The doc comment points to `docs/understand/layers.md#when-service-ts-becomes-services` and `docs/modules/tax-rules.md#the-pipeline`.
