---
source: tests/contract/cookie-auth.test.ts
source_sha256: c6a2c1e89062d6abab9566e1a6890919999a04ab5527e271c8add78c585d8349
context_sha256: 806482ef177418cb7f07f362a8fae9e165511388c97e3d1465b45d518afa9f1e
generated_at: 2026-12-14T15:17:42.625779+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/cookie-auth.test.ts

## Purpose
Contract tests for the session cookie used as a credential. A `cookie`-mode browser carries no bearer token, so the spec's declared `cookieAuth` alternative and the origin-checked `403` on unsafe methods are its only contract. Other suites log in with `transport: 'bearer'` and never exercise these paths. The file sets the session mode itself, so it runs in both contract lanes.

## Key elements
- `FRONTEND` — the single allowed origin (`https://app.example`) used throughout the file.
- `browserCookie()` — creates a verified user (`browser@example.com`), logs in via `POST /account/login` without a `transport` field, and returns the `__Host-session=...` pair taken from `Set-Cookie`, ready to use as a `Cookie` header.
- `beforeEach` — calls `setEnvironment` with `NODE_SESSION_MODE: 'cookie'` and `NODE_CORS_ORIGIN: FRONTEND`.
- Test cases in `describe('a cookie-authenticated request')`:
  - `GET /account` with the cookie returns `200`.
  - `PATCH /account` with the cookie and `Origin: FRONTEND` returns `200`.
  - `PATCH /account` with the cookie and `Origin: https://evil.example` returns `403`.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`) — imported for its side effects. It is presumably what checks responses against the spec, but this file doesn't show that.
- `@tests/http` (`tests/support/http.ts`) — supplies `api()`, the request client used for every call.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) — `setupTestDb()` is called at module top level to prepare the test database.
- `@tests/environment` (`tests/support/environment.ts`) — supplies `setEnvironment`, used to set the session mode and CORS origin before each test.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`) — supplies `createUser` and `PLAIN_PASSWORD` for creating the logged-in user.
- `tests/support/api.ts` is a graph neighbor, but this file doesn't import it directly.

## Notes
- The login deliberately omits `transport`, so the server issues the cookie as it would for a real browser.
- `browserCookie` uses a non-null assertion on the `__Host-session` cookie lookup, so a login that sets no such cookie fails with a `TypeError` instead of a clear assertion message.
- The write tests send a body (`username`) alongside the cookie and `Origin` header, so the origin check is exercised on a request that is otherwise valid.
