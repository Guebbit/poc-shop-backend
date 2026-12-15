---
source: src/modules/account/tests/integration/idle-timeout.test.ts
source_sha256: c1ae6aa61f0b9f63030b3dfe2ef2ea8df39108dfe8dc7202ec6451b14e7a470a
context_sha256: 4971018a53244748e27af7a42bbf6121572181bab6fc80e9a267eddb42e36016
generated_at: 2026-12-14T11:49:17.126388+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/idle-timeout.test.ts

## Purpose
Integration tests, run over real HTTP, for the staff idle timeout and the staff session lifetime cap. They run in both session modes (`jwt` and `cookie`). They check that an idle staff session ends with `401 SESSION_IDLE` and is revoked, that customers are never idled out, and that a request marked passive doesn't count as activity. They also check the `activity` countdown fields returned to the client.

## Key elements
- `MODES`: `['jwt', 'cookie']`. Used with `describe.each` to run the idle and lifetime suites in each mode.
- `LIMIT` (1800 s): the staff idle limit. It is set in `beforeEach` through `NODE_SESSION_IDLE_TIME_STAFF`.
- `CAP` (86 400 s): the staff lifetime cap, set through `NODE_SESSION_LIFETIME_STAFF`.
- `signInAs(role, remember?)`: creates a verified `customer` or `editor` user, logs in with `transport: 'bearer'`, and returns the user and a `Bearer …` header.
- `idleFor(userId, seconds)`: backdates `lastUsedAt` on the user's sessions through `sessionModel`.
- `signedInFor(userId, seconds)`: backdates `startedAt` and sets `lastUsedAt` to now.
- `signInStaff()`: logs in an editor with the default transport and returns the user and the `__Host-session` refresh cookie.
- Suites:
  - **Idle timeout, per mode**:
    - A session within the limit continues.
    - A session past the limit gets `401 SESSION_IDLE` and its session rows are removed. A public read (`/locales`) also gets `SESSION_IDLE`.
    - Customers are never idled out, and `'0'` switches the timeout off.
    - Ordinary requests update `lastUsedAt`. Requests with the `Session-Passive: true` header do not.
    - `activity.idleTimeoutSeconds` and `idleRemainingSeconds` are computed from the saved stamp when the request doesn't write one, and from now when it does.
    - `lifetimeRemainingSeconds` appears for staff under a cap. It is absent for customers and when the cap is `0`.
    - `POST /account/sessions/current/touch` returns the idle clock for staff and only `lastActiveAt` for customers.
  - **`POST /account/refresh` (jwt mode)**: an idled-out staff family gets `401 SESSION_IDLE` and the family is removed. A family within the limit refreshes with 200.
  - **Lifetime cap, per mode**: the visible cases show a busy staff session signed in past the cap getting a plain `401 UNAUTHORIZED` with its session revoked. A session inside the cap carries on, and a customer is never capped. The file continues past this point.

## Relationships
- `@tests/http` (`api()`), `@tests/setup-test-db` (`setupTestDb()`), `@tests/environment` (`setEnvironment`) and `@tests/cookies` (`cookieHeader`) provide the HTTP client, the test database, per-test env overrides and cookie extraction.
- `@modules/users/tests/factories` provides `createUser` and `PLAIN_PASSWORD`.
- `../factories` (account) provides `sessionRowsOf`, used to assert on stored session rows.
- `../../model` provides `sessionModel`, used to backdate session timestamps directly.
- `@kernel/access/tenant` (`DEPLOYMENT_TENANT_ID`) and `@modules/access/tests/factories` (`seedMembership`) are imported. The visible portion doesn't use them, so they are probably used in the part of the file that isn't shown.
- Endpoints exercised: `/account/login`, `/account`, `/locales`, `/account/refresh` and `/account/sessions/current/touch`.

## Notes
- Idle time is simulated by rewriting `lastUsedAt` or `startedAt` in the database, not by waiting or faking timers.
- The activity stamp is written off the request's path. Tests that read it afterwards wait 100 ms first.
- The saved-stamp case asserts the remaining idle time is floored, so the client's countdown never outlasts the server's.
- Idle expiry returns `SESSION_IDLE`. Lifetime-cap expiry returns a generic `UNAUTHORIZED`.
