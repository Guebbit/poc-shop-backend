---
source: tests/integration/kernel/session-failure-fails-closed.test.ts
generated_at: 2026-12-15T06:39:48.067902+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/kernel/session-failure-fails-closed.test.ts

## Purpose
Integration test, run over real HTTP with supertest, checking that a failure to resolve a session is treated as a fault and not as an anonymous guest. Only the auth resolver is faked. The real `getAuth`, `isAuth`, stream cookie guards and global error handler run. A resolver miss (refused token) gives 401 `invalid_token`, except on routes that take no sign-in. Any other rejection reaches the error handler and gives 500, or 503 for an outage. The file declares `// requires-module: observability`.

## Key elements
- `fromBearer` / `watchCookie`: `jest.fn` mocks that control what the faked resolver returns for bearer tokens and stream session cookies.
- `registerAuthResolver({...})`: installs the fake resolver. `fromCookie` always returns a `malformed` miss, `cookieAuthenticates` returns `false`, and `clearDeadCookie` is a mock.
- Express `app` routes:
  - `/public`: `getAuth` only.
  - `/protected`: `getAuth` and `isAuth`.
  - `POST /account/login`: `getAuth`, with a contract path marked `security: []`.
  - `/stream/session`: `requireSessionViaCookie()`. It stores the admitted request in `admitted`.
  - `/stream/permission`: `requirePermissionViaCookie('read', 'ObservabilitySnapshot')`.
  - `handleUncaughtError`, registered last.
- Test group "a session that cannot be resolved":
  - An unexpected error gives 500 on both protected and public routes.
  - A `MongooseServerSelectionError` gives 503.
  - A `miss` gives 401 on protected and public routes. The public route also sends `WWW-Authenticate: Bearer error="invalid_token"`.
  - A `miss` on the security-open login route still gives 200.
- Test group "a stream cookie that cannot be resolved":
  - An outage gives 503 on both stream routes.
  - An unexpected error gives 500 on both.
  - A `miss` gives 401 on both.
  - A resolved context with no roles makes the permission route's rule check throw, and the route gives 500, not 401.
- `openStream()`: opens `/stream/session` with a valid resolved context and returns the admitted `Request`.
- Test group "an open stream whose recheck cannot be answered":
  - When `sessionRecheck` returns a `miss`, `stillSignedInViaCookie` resolves `false` and `logger.warn` is not called.
  - When `sessionRecheck` rejects, both `stillSignedInViaCookie` and `stillHoldsRuleViaCookie` resolve `false` and log `'Session recheck failed'` with `{ error }`.

## Relationships
- `src/app/error-handling.ts` (`handleUncaughtError`): the real final handler. It maps thrown errors to 500 or 503.
- `src/kernel/authentication.ts` (`registerAuthResolver`): the seam where the fake resolver is injected.
- `src/kernel/middlewares/authorizations.ts`: the code under test. It provides `getAuth`, `isAuth`, `requireSessionViaCookie`, `requirePermissionViaCookie`, `stillSignedInViaCookie` and `stillHoldsRuleViaCookie`.
- `src/infrastructure/adapters/logger.ts` (`logger`): `logger.warn` is spied on to assert whether a recheck failure is logged.
- `tests/support/callers.ts` (`asCustomer`): builds the customer context that `openStream` uses for an admitted stream.

## Notes
- `registerAuthResolver` runs once at module load. Only the mocks are reset, in each group's `beforeEach`.
- The `logger.warn` spies are created with `jest.spyOn` inside tests and are not restored in the file shown.
- `app.use(cookieParser())` is registered after the three bearer routes and before the stream routes, so only the stream routes get parsed cookies.
- The stream cookie name used in the tests is `__Host-session`.
