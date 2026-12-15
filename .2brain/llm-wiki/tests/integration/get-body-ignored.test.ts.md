---
source: tests/integration/get-body-ignored.test.ts
source_sha256: 6616645e67ceef8ed9ccc007478e223176463957f3d1f72004b7ce5b36b94bbe
context_sha256: a6a7af0b16cd49e3ef795a3f1a004e335a2959d0624998e1a89367993aac869b
generated_at: 2026-12-14T15:38:15.415567+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/get-body-ignored.test.ts

## Purpose
Integration test asserting that a request body sent on a GET is never read: the response matches the one from the bare request. It backs the rule (RFC 9110 §9.3.1, Zalando guidance) that `src/app/security.ts` skips the JSON parser for GET and HEAD, so no controller or cache key can see a body. See `docs/understand/request-input.md#the-rules-behind-the-table`.

## Key elements
- `HOSTILE_BODY` — `{ page: 'not-a-number', from: '2026-03-31', to: '2026-03-01' }`. This is a body the `search` surface would read first and refuse with 422.
- `describe('a GET body is ignored')` with a parameterized `it.each` over `[url, staff]` pairs:
  - `/config` (no auth), `/notes` (staff), `/locales` (no auth), `/users` (staff), `/webhooks/subscriptions` (staff).
  - Each case authenticates as `admin` and adds the `Authorization` bearer header only when `staff` is true.
  - It sends the bare GET and the GET with `HOSTILE_BODY`, then expects both to return status 200 and equal bodies.

## Relationships
- `tests/support/http.ts` — supplies `api()` (the request builder) and `authenticateAs()` (returns the `bearer` token). Imported via the `@tests/http` alias.
- `tests/support/setup-test-db.ts` — `setupTestDb()` is called at module level to prepare the test database. Imported via `@tests/setup-test-db`.
- `tests/support/api.ts` — a graph neighbor, but not imported directly by this file.

## Notes
- The test never asserts the 422 explicitly. A 200 on the with-body request, identical to the bare one, is the proof that the body was ignored.
- Both requests in each case use the same headers, so any difference could only come from the body.
