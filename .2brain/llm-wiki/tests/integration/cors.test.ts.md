---
source: tests/integration/cors.test.ts
source_sha256: ae78ac66b1184e69da84a3ecc754ad527fde3268f6e16986ac29413b2823fa83
context_sha256: 4f45cb1ab0ee12162c26b37a3a60c14f07e75bc4bfeb42627601fb9968b7d330
generated_at: 2026-12-14T15:35:45.949961+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/cors.test.ts

## Purpose
Integration tests pinning how the app's CORS layer treats allowed, disallowed, and absent `Origin` headers. The central property: refusing an origin means omitting the `Access-Control-Allow-Origin` header, never failing the request (e.g. via `callback(new Error(...))`, which would turn valid calls into 500s). Tests run against the real app through the shared harness, so they cover the real middleware order.

## Key elements
- `ALLOWED_ORIGIN`: first entry of `NODE_CORS_ORIGIN` (comma-split), falling back to `http://localhost:8080`. Read from the environment so the test doesn't pass for the wrong reason when a checkout configures it.
- `DISALLOWED_ORIGIN`: `https://evil.example.com`, an origin no deployment would allow.
- `describe('CORS')` cases:
  - Allowed origin is reflected in `access-control-allow-origin`.
  - Disallowed origin gets a normal 200 (`status: 'ok'`) with no allow header.
  - `Vary: Origin` is present for allowed, disallowed, and no origin (`it.each`), and appears exactly once when `cors` adds its own.
  - `POST /notes` unauthenticated with a disallowed origin returns 401, not a server error, and has no allow header.
  - A request with no `Origin` returns 200 with no allow header (a literal `*` must not be returned, since the config reflects origins and uses credentials).
  - A disallowed `OPTIONS /notes` preflight returns 204 with no allow header.
  - Preflight allows the `antibot-challenge-token`, `analytics-consent` and `session-passive` request headers.
  - Browsers can send `If-Match` (preflight on `PATCH /notes/:id`) and read `ETag` (`access-control-expose-headers`).
  - `access-control-expose-headers` includes `location`, `content-disposition`, `idempotent-replayed`, `ratelimit` and `ratelimit-policy`, and excludes `cache-status`.

## Relationships
- `tests/support/api.ts`: provides `api()` (imported as `@tests/api`), the request client used for every call.
- `tests/support/setup-test-db.ts`: provides `setupTestDb()` (imported as `@tests/setup-test-db`), called once at module top level to prepare the test database.

## Notes
- The allowed-header and exposed-header lists are a contract with browser clients: a missing entry silently breaks the real request or hides a response header from JS, rather than producing a visible 4xx.
- A credentialed cross-origin call can only read explicitly named headers, because `*` does not work with credentials. This is why the expose list is spelled out.
- The app, not `cors`, adds `Vary: Origin` for every caller, so header-less answers to refused origins aren't cached under the frontend's key.
