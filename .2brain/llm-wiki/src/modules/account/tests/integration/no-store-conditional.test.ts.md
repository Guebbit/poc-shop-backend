---
source: src/modules/account/tests/integration/no-store-conditional.test.ts
source_sha256: 82f59acf978cce47941fe239152b147823b1e8e36dcbd52cb7282bc1ccbc8781
context_sha256: a6a7af0b16cd49e3ef795a3f1a004e335a2959d0624998e1a89367993aac869b
generated_at: 2026-12-14T11:50:32.527827+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/no-store-conditional.test.ts

## Purpose
Integration test verifying that a `no-store` response still honors conditional requests. Per RFC 9110 §13.1.2, `no-store` binds caches, not the origin, so a matching `If-None-Match` must still yield a 304. The account router mounts the `noStore` middleware, so `GET /account/sessions` serves as the probe.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `describe('GET /account/sessions with its own tag')` with one test: "answers an empty 304 that keeps the ETag and no-store".
  - Authenticates as `'user'` and gets a `bearer` token.
  - Makes a warm-up request, then a second request to capture `first.headers.etag`.
  - Sends a third request with `If-None-Match` set to that ETag.
  - Asserts the third response has status `304`, an empty body (`text === ''`), the same `etag`, and `cache-control: no-store`.

## Relationships
- `@tests/http` provides `api()` (the request builder used for `.get(...)`) and `authenticateAs()` (returns the bearer token). This likely resolves to `tests/support/http.ts`, with `tests/support/api.ts` as a related helper. The file imports neither by that path.
- `@tests/setup-test-db` provides `setupTestDb()`, likely `tests/support/setup-test-db.ts`.

## Notes
- The warm-up request is deliberate. The session's `lastUsedAt` is throttled, so the first read after sign-in may touch the row and change the body, and that would change the ETag. Without the warm-up, the test could fail for unrelated reasons.
- The ETag comes from a live response, not a fixed value, so the test doesn't depend on how the tag is computed.
