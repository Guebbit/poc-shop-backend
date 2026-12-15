---
source: tests/integration/stale-bearer-public-routes.test.ts
source_sha256: 17c995eac2aced086eb43d8ebbbcdcad412fc6aa205a0452e60623af3f463f1b
context_sha256: b25898ed1ad7b6b6290f756801a50142f44fbb0b59665f0dffb63797dc1226b5
generated_at: 2026-12-14T15:51:40.610973+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/stale-bearer-public-routes.test.ts

## Purpose
Integration test verifying that a bearer token that no longer names a live session (revoked) is refused with 401 `invalid_token` on the public route `GET /locales/:locale`, rather than being quietly served as a guest. This lets clients refresh and continue as the same user. Requests with no token remain guest reads, and a still-valid bearer is served normally.

## Key elements
- `describe('a revoked bearer on GET /locales/:locale')` with three cases:
  - Revoked bearer: after `dropAllSessions(user.id)`, expects status 401 and `www-authenticate: Bearer error="invalid_token"` (RFC 6750 §3.1).
  - No bearer: expects 200 (guest read).
  - Valid bearer: expects 200.
- `setupTestDb()`: called at module level to prepare the test database.
- `authenticateAs('user')`: creates a user and returns `{ user, bearer }`.
- `dropAllSessions(userId)`: invalidates the user's sessions so the bearer becomes stale.
- `api()`: HTTP client used for `.get(...).set('Authorization', bearer)`.

## Relationships
- `tests/support/http.ts`: source of `api` and `authenticateAs` (imported via the `@tests/http` alias).
- `tests/support/setup-test-db.ts`: provides `setupTestDb` (via `@tests/setup-test-db`).
- `src/modules/account/tests/factories.ts`: provides `dropAllSessions`.
- `tests/support/api.ts`: a graph neighbor, but not imported directly in this file.

## Notes
- Only the locales route is covered here. The header comment says the tasks and analytics routes are in a sibling test, `tests/integration/stale-bearer-public-routes-shop.test.ts`, and that the idle-session reason is covered in `account`'s own suite next to the idle timeout.
- The "no token is still a guest" and "valid token" cases act as controls, so the 401 applies only to stale tokens.
