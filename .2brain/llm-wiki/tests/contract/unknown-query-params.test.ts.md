---
source: tests/contract/unknown-query-params.test.ts
source_sha256: c32d91f7b9955af11e613cad04ca7685d9f376e5069e5430811e6349e105c98e
context_sha256: 9b402de1c039e647f20747f3a8db7445b6e3cb5632806c74abcde2699532ad79
generated_at: 2026-12-14T15:20:31.405599+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/unknown-query-params.test.ts

## Purpose
Contract test asserting that an unknown query parameter on a list read is rejected with HTTP 422 rather than silently ignored. A dropped filter would return everything the caller may read, as if the filter had been applied. The motivating case is `?actorUserId=` on the audit read, which was documented but never declared, so it was ignored until someone tried it.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `describe('a stray query parameter on a list read')` — the single suite.
- Test "refuses the documented-but-undeclared actorUserId filter on the audit read" — authenticates as `admin` via `authenticateAsRole('admin')`, sends `GET /audit?actorUserId=abc` with the bearer token in the `Authorization` header, and expects status `422`.

## Relationships
- `@tests/contract` — imported for side effects only (`import '@tests/contract'`), which presumably sets up contract-test helpers (likely `tests/support/contract.ts`).
- `@tests/setup-test-db` — provides `setupTestDb`, from `tests/support/setup-test-db.ts`.
- `@tests/http` — provides `api` (the request client) and `authenticateAsRole` (returns a `bearer` value). The graph lists `tests/support/http.ts` and `tests/support/api.ts` as neighbors.

## Notes
- The header comment says the general sweep over every route with a query fixture lives in `request-contract.test.ts`; this file covers only the specific `/audit` regression.
- The test checks only the status code, not the error body.
- Only one route (`/audit`) is covered here.
