---
source: src/modules/orders/tests/unit/config.test.ts
source_sha256: 9693cb72a1751dc90d1ec70b097270ffa2131b4cd70a414c203fdf38430000b7
context_sha256: 97bd9cf5087fa51a3e279666c08e6d1e426d7882b929f11021be3d932db9e6a1
generated_at: 2026-12-14T13:34:45.245910+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/config.test.ts

## Purpose
Unit tests for the orders module's environment-driven configuration. They cover the boot-time gate (shop identity and legal country, withdrawal period) and the runtime config readers: admin order limits, frontend order links, withdrawal period, and PII retention windows. All of it reads env vars, so no integration setup is needed.

## Key elements
- `IDENTITY` / `IDENTITY_VARIABLES`: valid values for the required shop identity variables (`NODE_LEGAL_NAME`, `NODE_LEGAL_STREET`, `NODE_LEGAL_CITY`, `NODE_LEGAL_ZIP`, `NODE_LEGAL_PHONE`) and their key list.
- `TOUCHED`: every env var the suite reads. It is passed to `withoutEnvironmentInThisFile` so they are cleared before each case and restored after the file.
- `configure()`: sets a fully valid deployment (`NODE_ENV=development`, `NODE_URL`, `NODE_LEGAL_COUNTRY=IT`, `NODE_SHOP_TIMEZONE`, identity). Cases then break one thing.
- `OPERATOR_VARIABLES`: the five variables orders requires at boot (name, street, city, zip, country).
- Test groups:
  - **the operator boot gate**: each missing variable makes `assertModuleConfig([ordersModule], [])` throw `"<NAME> is required with the orders module"`. With all five set, it boots.
  - **the admin order limits**: defaults are 100 lines and 99,999 units per line. Env overrides are read. Values above the schema ceiling (`createOrderBodyItemsMax`, `createOrderBodyItemsItemQuantityMax`) are clamped to it. A limit below 1 throws.
  - **orderFrontendLink**: builds `http://localhost:8080/en/orders/<id>` by default. `NODE_FRONTEND_LINK_ORDER` overrides the template. The id is URL-encoded.
  - **orderPagePath**: fills and encodes the id in the template (`orders/<id>`), and follows the override.
  - **the withdrawal period**: defaults to 30. At boot, 20 is rejected and 21 is accepted and read back.
  - **the order PII claim window**: `orderPiiDaysAfterGuarantee` defaults to 0 and `orderPiiDaysUndelivered` to 540. Both are overridable via env.

## Relationships
- `@kernel/module-config` (`src/kernel/module-config.ts`): supplies `assertModuleConfig`. The boot-gate tests call it with `ordersModule`, so the manifest wiring is exercised, not just the config functions.
- `../../config` (`src/modules/orders/config.ts`): provides the readers under test: `maxAdminOrderLines`, `maxAdminOrderLineQuantity`, `orderFrontendLink`, `orderPagePath`, `withdrawalPeriodDays`, `orderPiiDaysAfterGuarantee`, `orderPiiDaysUndelivered`.
- `../../module` (`src/modules/orders/module.ts`): the `ordersModule` manifest passed to `assertModuleConfig`.
- `@tests/environment` (`tests/support/environment.ts`): `setEnvironment` sets or unsets env vars. `withoutEnvironmentInThisFile` isolates them per file.

## Notes
- Boot-gate cases must set `NODE_ENV` to something other than `test`, because the gate short-circuits under the test environment. `configure()` sets it to `development`.
- Boot-gate cases go through `assertModuleConfig` rather than reading the manifest directly, because the wiring is part of what is being checked.
- The admin limit ceilings (`createOrderBodyItemsMax`, `createOrderBodyItemsItemQuantityMax`) are imported from `@api/schemas.zod`; the test asserts that env values above them do not widen the contract.
- The `orderFrontendLink` default and its env override live in the orders module's config, not in `src/infrastructure/http/frontend-link.ts`, which only turns a resolved template into a URL.
- The comment on the withdrawal test says 20 days is rejected because it is less than the legal minimum plus the longest roll-over. The test only shows that 21 is the lowest accepted value.
- The `NODE_ORDER_PII_DAYS_*` variables are set in the PII test but are not listed in `TOUCHED`, so they are not cleared or restored by the helper.
