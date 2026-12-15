---
source: src/modules/shop/tests/unit/config.test.ts
source_sha256: 0d81299ffb9f40a72281e271d0c76121db690810af75f72326f9b758c314fce5
context_sha256: dc4f2582ec007cfa5224cbef8f1ca172f11c21fa6d63e6f525df0493d6686e15
generated_at: 2026-12-14T14:15:01.766894+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/tests/unit/config.test.ts

## Purpose
Unit tests for the shop module's own settings, all of which are plain environment reads: the VAT/legal country, time zone, operator phone, return address (with fallback to the operator's), return-postage payer, ship-to countries and currency. Boot-time checks are driven through `assertModuleConfig` rather than by inspecting the manifest, so the module's wiring is exercised too.

## Key elements
- `IDENTITY`, `COUNTRY`, `IDENTITY_VARIABLES`: valid operator env values (name, street, city, zip, phone; country kept separate) and the list of the identity variable names.
- `TOUCHED`: every env variable the gate reads. It is passed to `withoutEnvironmentInThisFile` so each is cleared before each case and restored after the file.
- `configure()`: sets `NODE_ENV=development`, `NODE_URL`, the country, `NODE_SHOP_TIMEZONE=Europe/Rome` and the identity. Each case starts from this valid deployment and breaks one thing.
- `OPERATOR_VARIABLES`: the five variables (name, street, city, zip, country) that the shop requires at boot.
- Test groups:
  - **Jurisdiction:** `shopCountry()` is read per call.
  - **Time zone:** boot fails when it is unset or a fixed offset such as `+01:00`. `shopTimezone()` canonicalises `europe/rome` to `Europe/Rome` and throws when unset.
  - **`shipToCountries`:** defaults to the shop country. It upper-cases and trims a configured list.
  - **Operator boot gate:** `it.each` refuses boot when any of the five variables is missing, with the message "`<name>` is required with the shop".
  - **Phone boot gate:** `NODE_LEGAL_PHONE` is required with the shop module but not with `site` alone.
  - **`traderPhone`:** reads the phone and throws a ConfigError when it is unset.
  - **`returnAddress`:** falls back to the shop address. A configured address has its country upper-cased. A partly-set return address counts as unset.
  - **`returnPostagePayer`:** defaults to `consumer`. `shop` is accepted. Any other value throws.
  - **`shopCurrency`:** defaults to `EUR`, reads `NODE_DEFAULT_CURRENCY` and upper-cases it. `EURO` and `XYZ` are refused at boot.

## Relationships
- `@kernel/module-config`: supplies `assertModuleConfig`, called as `assertModuleConfig([shopModule], [])`.
- `src/modules/shop/module.ts`: the shop module under test, passed to the gate.
- `src/modules/shop/service.ts`: supplies the readers under test: `shopCountry`, `shopTimezone`, `shipToCountries`, `traderPhone`, `returnAddress`, `returnPostagePayer`, `shopCurrency`.
- `src/modules/site/module.ts`: used as a contrast case. A deployment with `site` but not shop does not need `NODE_LEGAL_PHONE`.
- `tests/support/environment.ts` (imported as `@tests/environment`): `withoutEnvironmentInThisFile` and `setEnvironment` isolate and set env state.

## Notes
- The gate short-circuits when `NODE_ENV` is `test`, so every boot-gate case must move it away from `test`. `configure()` does this by setting `development`.
- Reader-only cases (`returnPostagePayer`, `shopCurrency` defaults, and `shopTimezone` when unset) skip `configure()` and set only the variable they test.
- Setting a variable to `undefined` through `setEnvironment` is how a case simulates it being absent.
