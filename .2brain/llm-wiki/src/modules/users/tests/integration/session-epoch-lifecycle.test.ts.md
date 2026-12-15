---
source: src/modules/users/tests/integration/session-epoch-lifecycle.test.ts
source_sha256: aae4603f5d5c711e95cc77196100a530de3fa6d9b35087c7f73e3b331107d992
context_sha256: 734e26721965df89d80837d7249af2b83abcd0b378d79bfb5a6b6ba0d0a3f9da
generated_at: 2026-12-14T14:46:44.984256+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/session-epoch-lifecycle.test.ts

## Purpose
HTTP-level integration tests for the session epoch (ASVS V7.4.2). When an admin deactivates or soft-deletes an account, the account's session epoch moves, so tokens issued earlier stay dead even after the account is reactivated or restored. Previously only the `active`/`deletedAt` gate blocked them, so clearing either brought old tokens back. Each test drives the admin's request, then the old token holder's next request.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `PAST_THE_SECOND_MS` (1100) and `nextSecond()` — sleep past a whole second, because the epoch and a token's `auth_time` compare in whole seconds.
- `loginAs(email)` — logs in via `POST /account/login` with `PLAIN_PASSWORD` and returns a `Bearer <token>` string.
- `statusWith(bearer)` — calls `GET /account` with that bearer and returns the status code (200 if the token is live, 401 if not).
- `describe('deactivating an account')`:
  - Tokens held before deactivate and activate return 401 afterwards.
  - The owner can log in again after reactivation (a login made after a `nextSecond()` wait returns 200).
  - An ordinary edit (`PUT /users/:id` with a new username) does not end sessions; the held token still returns 200.
- `describe('soft-deleting an account')`:
  - Tokens held before `DELETE /users/:id` and `POST /users/:id/restore` return 401 afterwards.

## Relationships
- `@tests/http` (`tests/support/http.ts`) supplies `api()`, the HTTP client used for every request, and `authenticateAs('admin')`, which returns the admin bearer.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) supplies `setupTestDb`.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`) supplies `createUser` (verified `customer` users) and `PLAIN_PASSWORD`.
- `tests/support/api.ts` and `src/modules/account/tests/unit/family-liveness.test.ts` are graph neighbors, but this file does not import them directly.

## Notes
- Each test waits about 1.1 s with a real timer (`nextSecond`), so the suite is slow by design. In the first deactivate test and the restore test, the wait sits between login and the admin action so the epoch lands in a later second than the token's `auth_time`. In the sign-in-again test, it sits between the admin actions and the new login, so the new token is stamped after the epoch.
- The admin actions' responses are not asserted. Only the later token status is checked.
