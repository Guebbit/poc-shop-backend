---
source: src/modules/site/tests/unit/operator-identity.test.ts
source_sha256: 54c486749d1e0ed19764623400090fc0ad21e1886e389e1a35599ed78d8737ee
context_sha256: 130c40d16803582c2b10d637b0b97dbb1574ec77f3b6272dd79cad3cd8776a9f
generated_at: 2026-12-14T14:16:22.387773+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/tests/unit/operator-identity.test.ts

## Purpose
Unit tests for the site module's operator identity, which is read live from `NODE_LEGAL_*` environment variables. They cover boot behavior (the site boots without an operator), the `operatorIdentity` and `operatorIdentityIfSet` readers, and the `requireOperator` check that a module selling things would add. The reads are pure env lookups, so no integration setup is needed.

## Key elements
- **`REQUIRED` / `REQUIRED_VARIABLES`**: the five required variables (`NODE_LEGAL_NAME`, `NODE_LEGAL_STREET`, `NODE_LEGAL_CITY`, `NODE_LEGAL_ZIP`, `NODE_LEGAL_COUNTRY`) with valid values, and their names as a typed key list.
- **`withoutEnvironmentInThisFile([...])`**: clears the five required variables plus `NODE_LEGAL_PHONE`, `NODE_LEGAL_VAT_NUMBER`, `NODE_LEGAL_TRADE_REGISTER`, `NODE_LEGAL_REGISTRATION_NUMBER`, `NODE_LEGAL_EMAIL` and `NODE_SUPPORT_EMAIL`, so each test starts from a clean environment.
- **"the operator at boot"**: `assertModuleConfig([siteModule], [])` does not throw with no `NODE_LEGAL_*` at all, or with the required fields but no phone.
- **`operatorIdentity`**:
  - Returns the required fields plus `email`. Optional fields are left out when unset.
  - `email` is `NODE_SUPPORT_EMAIL` unless `NODE_LEGAL_EMAIL` is set, which then takes precedence.
  - Carries `phone`, `vatNumber`, `tradeRegister` and `registrationNumber` when set.
  - Throws an error naming the variable (e.g. `NODE_LEGAL_CITY`) when a required field is unset.
- **`operatorIdentityIfSet`**: returns `undefined` with none of the five set, or with any single one unset (`it.each` over `REQUIRED_VARIABLES`). With all five set it equals `operatorIdentity()`.
- **`requireOperator('the shop')(undefined, env)`**: returns one problem string per unset variable, in the form `"<VAR> is required with the shop"`. It returns `[]` when all five are set.

## Relationships
- `src/modules/site/services/operator-identity.ts`, re-exported through `src/modules/site/services/index.ts`: the code under test (`operatorIdentity`, `operatorIdentityIfSet`, `requireOperator`).
- `src/modules/site/module.ts`: `siteModule` is passed to `assertModuleConfig` for the boot cases.
- `src/kernel/module-config.ts`: provides `assertModuleConfig`.
- `tests/support/environment.ts` (imported as `@tests/environment`): provides `setEnvironment` and `withoutEnvironmentInThisFile`.

## Notes
- `assertModuleConfig` short-circuits under `NODE_ENV=test`, so the boot cases call `setEnvironment({ NODE_ENV: 'development' })` first.
- `requireOperator` is called with `undefined` as its first argument and an explicit env object as its second, so it can be tested without touching `process.env`.
- Setting a variable to `undefined` through `setEnvironment` is how the tests simulate it being unset.
