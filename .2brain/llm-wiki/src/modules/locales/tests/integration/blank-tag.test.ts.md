---
source: src/modules/locales/tests/integration/blank-tag.test.ts
source_sha256: e432125c0282f68cb208d00804d87552f5b644dfe1f3bea7a199a124b60ca656
context_sha256: a6a7af0b16cd49e3ef795a3f1a004e335a2959d0624998e1a89367993aac869b
generated_at: 2026-12-14T12:55:09.301911+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/integration/blank-tag.test.ts

## Purpose
Integration test that guards a single edge case: a `PATCH /locales/{locale}` request whose `{locale}` path segment is blank once trimmed (`/locales/%20`) must return a response instead of hanging. The tag normalizes to `''`, which matches no language id, so the write falls through to the ordinary 404.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database for the suite.
- `describe('PATCH /locales/{locale} with a blank tag')`: the only suite.
- `it('answers 404 to PATCH')`:
  - Authenticates as `admin` with `authenticateAs('admin')` and takes the returned `bearer`.
  - Sends `PATCH /locales/%20` with the `Authorization` header and body `{ name: 'Blank' }`.
  - Asserts the status is `404`.
  - Has a 15-second timeout, so a hang fails the test.

## Relationships
- `tests/support/setup-test-db.ts`: imported as `@tests/setup-test-db`; supplies `setupTestDb`.
- `tests/support/http.ts`: imported as `@tests/http`; supplies `api` (the request builder) and `authenticateAs` (the admin bearer token).
- `tests/support/api.ts`: not imported directly by this file. It is a graph neighbor only.

## Notes
- The test asserts only the status code, not the response body.
- The generous 15s timeout matters because the failure mode this guards against is a request that never answers.
