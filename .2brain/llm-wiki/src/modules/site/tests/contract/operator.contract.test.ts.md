---
source: src/modules/site/tests/contract/operator.contract.test.ts
source_sha256: ad81b11285ca101a761a4a1611d7e1d55208fff80e4c601bedb3aa6197dd8134
context_sha256: 82f62abeeceabe69f4a560a1b2e2453b67916eeed718668f2fd0239f9cec6cf9
generated_at: 2026-12-14T14:16:08.439829+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/tests/contract/operator.contract.test.ts

## Purpose
Contract tests for the `operator` member of the `GET /config` response. They check that the operator block is published once the deployment sets the five required `NODE_LEGAL_*` variables, is omitted when they aren't all set, and is never partially built.

## Key elements
- `REQUIRED`: the five required variables (`NODE_LEGAL_NAME`, `NODE_LEGAL_STREET`, `NODE_LEGAL_CITY`, `NODE_LEGAL_ZIP`, `NODE_LEGAL_COUNTRY`) with valid sample values.
- `withoutEnvironmentInThisFile([...])`: clears the five required variables plus the optional `NODE_LEGAL_PHONE`, `NODE_LEGAL_VAT_NUMBER`, `NODE_LEGAL_TRADE_REGISTER`, `NODE_LEGAL_REGISTRATION_NUMBER` and `NODE_LEGAL_EMAIL`, so each test starts with none of them set.
- `setupTestDb()`: sets up the test database for the suite.
- `beforeEach`: sets `NODE_SUPPORT_EMAIL`, the kernel's own member of `GET /config`. The endpoint returns 500 without it.
- Test cases in `describe('GET /config operator')`:
  - With the five set plus `NODE_LEGAL_PHONE`, status is 200 and `operator` equals `{ legalName, street, city, zip, country, email, phone }`. `email` is only checked with `expect.any(String)`.
  - With only the five set, `operator` has no `phone` and no `vatNumber` property.
  - With none set, status is 200 and the body has no `operator` property.
  - With the five set but `NODE_LEGAL_CITY` set to `undefined`, status is 200 and the body has no `operator` property.

## Relationships
- `@tests/contract` is imported for its side effects, which register the contract-test setup (`tests/support/contract.ts`).
- `@tests/setup-test-db` provides `setupTestDb` (`tests/support/setup-test-db.ts`).
- `@tests/http` provides `api()`, the client used to issue `GET /config` (`tests/support/http.ts`, and `tests/support/api.ts` as a neighbor).
- `@tests/environment` provides `setEnvironment` and `withoutEnvironmentInThisFile` for controlling env vars (`tests/support/environment.ts`).

## Notes
- The tests rely on `describe`, `it`, `expect` and `beforeEach` as globals. None of them are imported.
- The `email` in the full-operator case is only asserted as a string. The test does not set `NODE_LEGAL_EMAIL`, and the file doesn't show where the value comes from.
- Setting a variable to `undefined` through `setEnvironment` is how a test unsets it.
