---
source: tests/unit/scenarios/shop-accounts.test.ts
source_sha256: bcfa340b38796324d853e7b10a7e2cdb6d060ab909b6fa0ae71b0c4816b6d2ed
context_sha256: 1019f766a9d2a095beec9260ca9c108b95a66acb185922dd29674b3c58110352
generated_at: 2026-12-14T16:36:34.611487+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/shop-accounts.test.ts

## Purpose
Unit tests for the shop module's demo account, `warehouse`. Its seed password variable isn't listed in `scenarios/config.ts`. It is derived from the account name, and these tests hold that derivation to the documented name, `NODE_SEED_WAREHOUSE_PASSWORD`. The file only runs when the `account` and `shop` modules are present (`// requires-module: account, shop`).

## Key elements
- `satisfiesPolicy(password)`: returns whether the password passes `SignupBody.shape.password` from `@api/schemas.zod`. This is the check every password-setting endpoint enforces, reduced to a boolean.
- `reloadWith(warehouse)`: sets `NODE_SEED_WAREHOUSE_PASSWORD` through `setEnvironment` (`undefined` unsets it), calls `jest.resetModules()`, then dynamically imports `@scenarios/accounts`, so its constants are re-evaluated.
- `afterEach`: resets the module registry.
- Tests in `describe('the warehouse demo account')`:
  - With the variable set to `Env-Warehouse1!`, `seedCredentials.warehouse.password` equals that value.
  - With the variable unset, the password is non-empty and satisfies the signup password policy.
  - With the variable unset, `seedCredentials.warehouse.email` is `warehouse@example.com`, and `totpSecret` equals the exported `SEED_STAFF_TOTP_SECRET`.

## Relationships
- `scenarios/accounts.ts`: the module under test, imported as `@scenarios/accounts`. The tests read its `seedCredentials` and `SEED_STAFF_TOTP_SECRET` exports.
- `tests/support/environment.ts`: supplies `setEnvironment`, imported as `@tests/environment`, which sets or unsets the env var before each reload.

## Notes
- Each test must go through `reloadWith`. The credentials are computed when the module loads, so a static import would not reflect the env var.
- The fallback test checks only that the password is non-empty and policy-valid. It does not check for a specific value.
