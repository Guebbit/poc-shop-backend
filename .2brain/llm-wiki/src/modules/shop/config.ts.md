---
source: src/modules/shop/config.ts
source_sha256: ae3996bdadc1b2005e365dde503604ca5d385838a0ec6217ef9645b9daef1d34
context_sha256: 30ff0c324b257d2083e183bdd6d2b7205b1da66d24c4c871a014a230533a289a
generated_at: 2026-12-14T14:14:14.495902+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/config.ts

## Purpose
Declares the shop module's own settings (time zone, return address, return postage payer, ship-to countries, trading currency) as a config slice, and adds boot-time checks that the operator's legal identity and phone are present. Values are read per call rather than captured at import (the pattern `src/modules/inventory/config.ts` sets), so tests can vary them per case. A deployment corrects a setting with a restart.

## Key elements
- `shopConfig` — result of `defineConfig({ name: 'shop', check, shape })`. The shape defines these environment variables:
  - `NODE_SHOP_TIMEZONE` — `timeZone`, required (`minLength: 1`).
  - `NODE_RETURN_ADDRESS_NAME` — `text()`.
  - `NODE_RETURN_ADDRESS_COUNTRY` — `country()`.
  - `NODE_RETURN_POSTAGE_PAYER` — `choice` over `ReturnPostagePayer` values, default `'consumer'`.
  - `NODE_SHIP_TO_COUNTRIES` — `countries()`.
  - `NODE_DEFAULT_CURRENCY` — `currency`, default `'EUR'`.
- `phoneCheck` (module-private) — returns `['NODE_LEGAL_PHONE is required with the shop']` when `environment.NODE_LEGAL_PHONE` is missing or blank, otherwise `[]`. The file cites the CRD (Directive 2011/83/EU as amended by 2019/2161): a distance trader must state a telephone number, and the withdrawal form's "To" row prints it.
- `check` — combines `requireOperator('the shop')` refusals with `phoneCheck`.

## Relationships
- `@infrastructure/config/define` supplies `defineConfig`.
- `@infrastructure/config/fields` supplies the field builders: `choice`, `countries`, `country`, `currency`, `text`, `timeZone`.
- `@infrastructure/config/store` supplies the `Environment` type used by `phoneCheck`.
- `@modules/site` (`src/modules/site/index.ts`) supplies `requireOperator`. The shop requires the site's legal identity (name, address, country) at boot, although `site` treats it as optional. `site` owns that identity (`NODE_LEGAL_*`).
- `@types` supplies the `ReturnPostagePayer` enum behind the postage payer choice.
- `src/modules/shop/module.ts` and `service.ts` are neighbors in the graph. This file does not import them.

## Notes
- Out of scope by design:
  - Bank transfer settings belong to `payments`, which renders `transferInstructions`.
  - VAT rates are resolved by `products`; `orders` only freezes the number.
  - The legal identity belongs to `site`.
- The phone is the only legal-identity field the shop checks itself, because `site` leaves it optional and `requireOperator` does not cover it.
- Docs: `docs/modules/shop.md#configuration`.
