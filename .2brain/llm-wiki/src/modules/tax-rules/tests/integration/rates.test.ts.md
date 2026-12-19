---
source: src/modules/tax-rules/tests/integration/rates.test.ts
source_sha256: 296dfd9678cd83c3db4e00ac35dfed2c430c2164886c9e4bda9d41b363523bf6
context_sha256: 5497a1f5532a5d6136c367a66be1eca4ad8bcdb7ca3fa2069927b569f6197374
generated_at: 2026-12-19T12:21:28.620828+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/tests/integration/rates.test.ts

## Purpose
Integration tests for the VAT rate entries of the tax-rules module. They cover the HTTP endpoints (`POST` and `GET /tax-rules/rates`), the append-only repository surface, and `taxRulesService.rateFor` resolution. The module doc states the model: entries are added one at a time and never edited or removed. A rate is read as the newest entry of its class that has started. An entry may start today or later, never before. A correction is a new entry for the same class and day, and the newest one wins.

## Key elements
- **Setup**
  - Mocks `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`.
  - Calls `setupTestDb()`.
  - Runs `seedStartingRates` before each test.
  - Resets real timers and clears mocks after each test.
- **`noonOf(day)`** is a local helper. It returns the shop's noon on a given day, built from `startOfShopDay(day)` plus 12 hours.
- **`POST /tax-rules/rates`**
  - An admin adding an entry starting today gets `201`, a `location` header of `/tax-rules/rates`, and a body with `createdBy` set to the admin's id. The new rate is then visible through `rateFor`.
  - A start day before today gets `422` with the error on field `validFrom`, and nothing is stored.
  - The `zero` class gets `422`.
  - Rates of `1` and `-0.1` get `422`, because the valid range is [0, 1).
  - A customer (`user` role) gets `403` and nothing is added.
  - A stale bearer from `staleBearerFor(user, 'critical')` gets `401` with code `REAUTH_REQUIRED` and nothing is added.
  - Each added entry emits one audit event with action `ADMIN_TAX_RATE_CREATED`, target type `tax_rate` and the new id.
- **Append-only check** asserts that the sorted keys of `taxRateRepository` are exactly `create`, `isEmpty`, `newestOf` and `search`.
- **`rateFor`**
  - The entry in force today applies before a later entry starts. The later entry applies from its start day.
  - For the same class and day, the entry with the newest `createdAt` wins.
  - A later start day beats an earlier start day that was added afterwards.
  - Classes are independent of each other.
  - `zero` returns `0`. A class with no entry in force at a past date returns `undefined`.
- **`GET /tax-rules/rates`** returns `200` with every entry, past and future, ordered by newest start day first. The test expects 5 items.

## Relationships
- `../../services` (`taxRulesService`): `addTaxRate` and `rateFor` are called directly. The HTTP tests use `rateFor` to verify what was stored.
- `../../repository` (`taxRateRepository`): `search` is used to count stored entries. Its exported keys are asserted.
- `../../audit` (`taxRulesAuditActions`): supplies the expected audit action name.
- `../factories`: `addRate`, `dayFromToday`, `seedStartingRates` and `startingRate` seed and compute fixtures.
- `@infrastructure/observability/audit` (`emitAuditEvent`): mocked and observed through `observePort`.
- `@modules/shop` (`startOfShopDay`): converts a day string into the shop's day boundary.
- `@tests/*` support files:
  - `contract`: imported for its side effects.
  - `setup-test-db`: provides `setupTestDb()`.
  - `http`: provides `api`, `authenticateAs` and `staleBearerFor`.
  - `callers`: provides `testCallerContext`.
  - `ports`: provides `observePort` and the audit mock.

## Notes
- `jest.useRealTimers()` is reset in `afterEach`, but no test in this file enables fake timers.
- The "1 and -0.1" cases are checked only at the HTTP validation layer. The `GET` list test assumes `seedStartingRates` creates four entries, which plus the one added in the test gives 5.
