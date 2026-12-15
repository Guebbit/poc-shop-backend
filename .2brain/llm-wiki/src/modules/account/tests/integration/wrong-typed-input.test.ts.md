---
source: src/modules/account/tests/integration/wrong-typed-input.test.ts
source_sha256: dfd5b303bec6a7a8d24b0ec04a5e2a5ad522ae766b85ef85b047612baa2e6f77
context_sha256: a6a7af0b16cd49e3ef795a3f1a004e335a2959d0624998e1a89367993aac869b
generated_at: 2026-12-14T11:56:51.789476+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/wrong-typed-input.test.ts

## Purpose
Integration test asserting that `POST /account/email-change` answers **422** (never 500) when the `email` field has the wrong type. The module doc notes that the step-up guard runs before the body is read, so validation receives whatever the client sent.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `describe('POST /account/email-change with a wrong-typed email')` — the single suite.
- `it.each` table of invalid `email` values: a number (`5`), an object (`{ address: 'a@example.com' }`), an array (`['a@example.com']`), a boolean (`true`), and `null`.
- Each case:
  1. Calls `authenticateAs('user')` to get a `bearer` token.
  2. Sends `POST /account/email-change` via `api()` with the `Authorization` header and `{ email }` as the body.
  3. Expects `response.status` to be `422`.

## Relationships
- `tests/support/api.ts` and `tests/support/http.ts` — the test imports `api` and `authenticateAs` from `@tests/http`. `api()` builds the request and `authenticateAs` produces the bearer token. The graph lists both files, but the import path shown is `@tests/http`.
- `tests/support/setup-test-db.ts` — imported as `setupTestDb` from `@tests/setup-test-db` and invoked once to set up the DB for the suite.

## Notes
- The test authenticates as a regular `'user'` so the request passes the step-up guard. It only checks the status code, not the response body.
- `null` is deliberately included alongside the other wrong-typed values.
