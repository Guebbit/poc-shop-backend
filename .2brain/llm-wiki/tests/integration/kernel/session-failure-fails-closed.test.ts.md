---
source: tests/integration/kernel/session-failure-fails-closed.test.ts
generated_at: 2026-12-14T15:42:14.466726+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/kernel/session-failure-fails-closed.test.ts

## Purpose
Integration test, run over real HTTP with supertest, that a failure to resolve a session is treated as a fault and never as an anonymous guest. Only the auth resolver is faked. `getAuth`, `isAuth`, the cookie stream guards and the real global error handler run for real. A resolver MISS (a refused token) answers 401 `invalid_token`, except on routes the contract marks security-open. Any other rejection reaches the error handler and answers 500, or 503 for an outage. The file carries the `// requires-module: observability` marker.

## Key elements
- `fromBearer` / `watchCookie`: `jest.fn` mocks that stand in for the resolver's bearer-token and stream-cookie lookups.
- `registerAuthResolver({...})`: installs the fake resolver. `fromCookie` always returns `{ miss: 'malformed' }`, `cookieAuthenticates` returns `false`, and `clearDeadCookie` is a mock.
- Express `app` with these routes:
  - `GET /public`: `getAuth` only.
  - `GET /protected`: `getAuth` + `isAuth`.
  - `POST /account/login`: `getAuth` only. The comment says the contract marks it `security: []`, so `getAuth` exempts it.
  - `GET /stream/session`: `requireSessionViaCookie()`. It stores the admitted request in `admitted`.
  - `GET /stream/permission`: `requirePermissionViaCookie('read', 'ObservabilitySnapshot')`.
  - `cookieParser()` is mounted before the stream routes, and `handleUncaughtError` is last.
- `describe('a session that cannot be resolved')`: bearer-token cases.
  - An unexpected error gives 500 on both protected and public routes.
  - A `MongooseServerSelectionError` gives 503.
  - A `{ miss }` result gives 401. On the public route it also sets `WWW-Authenticate: Bearer error="invalid_token"`.
  - A miss on `/account/login` still gives 200.
- `describe('a stream cookie that cannot be resolved')`: the same outage (503), unexpected error (500) and miss (401) cases for both stream routes, via `it.each`. One extra case: a resolved context with no roles makes the rule check throw, and that gives 500, not 401.
- `openStream()`: admits a stream as `asCustomer('user-1')` through the real session guard and returns the captured request.
- `describe('an open stream whose recheck cannot be answered')`: tests the recheck functions after admission.
  - A refused session makes `stillSignedInViaCookie` resolve `false` without logging.
  - Any other failure in `stillSignedInViaCookie` or `stillHoldsRuleViaCookie` resolves `false` and logs a `'Session recheck failed'` warning with `{ error }`.

## Relationships
- `@kernel/authentication` (`src/kernel/authentication.ts`): supplies `registerAuthResolver`, the seam where the fake resolver is injected.
- `@kernel/middlewares/authorizations` (`src/kernel/middlewares/authorizations.ts`): the code under test. It supplies `getAuth`, `isAuth`, `requirePermissionViaCookie`, `requireSessionViaCookie`, `stillHoldsRuleViaCookie` and `stillSignedInViaCookie`.
- `@app/error-handling` (`src/app/error-handling.ts`): `handleUncaughtError` is mounted last, so the test checks the real 500/503 mapping.
- `@infrastructure/adapters/logger` (`src/infrastructure/adapters/logger.ts`): `logger.warn` is spied on to assert the recheck-failure warning, or its absence.
- `tests/support/callers.ts`: `asCustomer` builds the authenticated context for `openStream()`.

## Notes
- Cookie-based tests send `__Host-session=stream.token`.
- `admitted` is module-level state set by the `/stream/session` handler. `openStream()` throws if the guard did not admit the request.
- Tests override `request.sessionRecheck` directly to simulate recheck results.
- `fromBearer` and `watchCookie` are reset in `beforeEach`. The `logger.warn` spies are created per test and are not restored in this file.
