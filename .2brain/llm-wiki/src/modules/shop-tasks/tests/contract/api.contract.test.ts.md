---
source: src/modules/shop-tasks/tests/contract/api.contract.test.ts
source_sha256: 30415aa16256f418a0926b7f478c06a670aa868b5df94076cd2721ead077a21e
context_sha256: 9b402de1c039e647f20747f3a8db7445b6e3cb5632806c74abcde2699532ad79
generated_at: 2026-12-14T14:11:55.458075+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `GET /shop-tasks/summary` endpoint. They check that the endpoint returns a successful response for an administrator and for a role that opens fewer screens (`warehouse`), and that the response is never stored by a shared cache.

## Key elements
- `setupTestDb()`: called once at module level to prepare the test database.
- `describe('GET /shop-tasks/summary')`: the test suite, containing three tests:
  - **Administrator**: authenticates via `authenticateAs('admin')`, calls the endpoint with the bearer token, and expects status `200`.
  - **Reduced-screen role**: authenticates via `authenticateAsRole('warehouse')`, calls the endpoint, and expects status `200`.
  - **Caching**: as admin, expects the `cache-control` response header to match `/no-store/`.

## Relationships
- Imports `setupTestDb` from `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) to set up the database.
- Imports `api`, `authenticateAs` and `authenticateAsRole` from `@tests/http` (`tests/support/http.ts`). `api()` is used to issue requests, and the authenticate helpers return a `bearer` value for the `Authorization` header.
- Has a side-effect import of `@tests/contract` (`tests/support/contract.ts`). The file's header comment says the tests check the schema, but no schema assertion appears in this file, so that check presumably comes from this import.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The test titles say "matches the contract", but the only explicit assertion in the first two tests is `status === 200`. Any schema validation must happen through the `@tests/contract` import, whose behavior is not visible here.
- The `no-store` check is the only assertion on response headers.
