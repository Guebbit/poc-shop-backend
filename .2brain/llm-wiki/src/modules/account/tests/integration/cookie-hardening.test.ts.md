---
source: src/modules/account/tests/integration/cookie-hardening.test.ts
source_sha256: ad299fb0f878b2be4f49813a506fc0ca7747b0b6fb646f7f4924965e384338e7
context_sha256: 060fee0c90c837277f26cafc8207449ba50aec96c86f487145a03b3bfd7cf0f4
generated_at: 2026-12-14T11:47:18.032147+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/cookie-hardening.test.ts

## Purpose
Integration tests for the account module's cookie and cross-origin hardening. They check that the refresh cookie is `__Host-` prefixed with the expected attributes. They check that refresh is POST-only. They also check that the three endpoints a cookie alone authenticates (refresh, logout, the SSE streams) refuse a foreign `Origin` with 403.

## Key elements
- `FRONTEND` — `https://app.example`, the only origin set in `NODE_CORS_ORIGIN` for this file. A `beforeEach` applies it via `setEnvironment`.
- `login()` — creates a verified user with `createUser`, then POSTs `/account/login`. It returns `{ user, response, cookie }`. `cookie` is the `__Host-session` cookie as a `Cookie` header.
- `describe('the refresh cookie')` — checks the `__Host-session` `Set-Cookie` header:
  - It has `Secure`, `HttpOnly` and `Path=/`.
  - It has no `Domain`.
  - No legacy `jwt` cookie is set.
- `describe('POST /account/refresh')` — covers three cases:
  - It returns 200 from the frontend origin and with no `Origin` at all. The second request reuses the rotated cookie from the first response.
  - It returns 403 for `https://evil.example` even with a valid cookie. No session rows are added and none are marked `supersededAt`.
  - GET returns 405 with `Allow: OPTIONS, POST`.
- `describe('POST /account/logout')` — returns 204 from the frontend origin. It returns 403 from a foreign origin, and the user's session rows remain.
- `describe('the SSE streams…')` — an `it.each` over `/observability/events` and `/notifications/stream`. Each must return 403 for a foreign origin. The test names say the origin check happens before the cookie is examined.

## Relationships
- `@tests/http` (`tests/support/http.ts`) provides `api()`, the HTTP client used for all requests.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) provides `setupTestDb()`, called at module level to prepare the test DB.
- `@tests/environment` (`tests/support/environment.ts`) provides `setEnvironment`, used to set `NODE_CORS_ORIGIN`.
- `@tests/cookies` (`tests/support/cookies.ts`) provides `setCookie` (reads a raw `Set-Cookie`) and `cookieHeader` (builds a `Cookie` header from a response).
- `@tests/paths` (`tests/support/paths.ts`) provides `isDeployed(module)`, which filters the SSE cases.
- `@modules/users/tests/factories` provides `createUser` and `PLAIN_PASSWORD`.
- `../factories` (`src/modules/account/tests/factories.ts`) provides `sessionRowsOf(userId)`, used to inspect session rows.
- `tests/support/api.ts` is a listed neighbor, but this file doesn't import it directly.

## Notes
- The SSE cases run only for modules where `isDeployed(module)` is true. Otherwise the `it.each` list is empty.
- The 403 tests check that the session rows are unchanged, so a rejected request must not rotate or revoke anything.
