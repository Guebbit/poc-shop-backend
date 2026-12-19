---
source: tests/integration/kernel/session-failure-fails-closed.test.ts
source_sha256: b03c41fbc72b476834553eadff66340329a37859f4dd9717f9c32f7c00559778
context_sha256: 2ff327eff88fce6c18ce1da7ba93a6015ec7780429038d6aaf4d026c941f3f15
generated_at: 2026-12-19T12:36:32.633555+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/kernel/session-failure-fails-closed.test.ts

## Purpose
Integration test, run over real HTTP with supertest, that a failure while resolving a session is treated as a fault and never as a guest. Only a *miss* (a refused token or cookie) yields 401 `invalid_token`, apart from one route whose contract takes no sign-in. Any other rejection from the resolver reaches the global error handler, which answers 500, or 503 for an outage. The same rule is checked for the live-stream cookie guards and for their later rechecks. Only the auth resolver is faked.

## Key elements
- `fromBearer` / `watchCookie`: `jest.fn` mocks that stand in for the resolver's bearer-token and stream-cookie lookups. Each test sets what they return or reject.
- `registerAuthResolver(...)`: installs the fake resolver. `fromCookie` always returns `{ miss: 'malformed' }`, `cookieAuthenticates` returns `false`, and `clearDeadCookie` is a mock.
- `app`: a small Express app with these routes, ending in the real `handleUncaughtError`:
  - `/public`: `getAuth` only.
  - `/protected`: `getAuth` then `isAuth`.
  - `/account/login`: a POST that the contract marks `security: []`, behind `getAuth`.
  - `/stream/session`: `requireSessionViaCookie()`. It stores the admitted request in `admitted`.
  - `/stream/permission`: `requirePermissionViaCookie('read', 'ObservabilitySnapshot')`.
- `openStream()`: opens `/stream/session` through the real guard with a valid fake session and returns the admitted request, so the recheck functions can be run on it.
- Test groups:
  - **Unresolvable session (bearer):** an unexpected error gives 500, on public routes too. A `MongooseServerSelectionError` gives 503. A `{ miss }` result gives 401 with `WWW-Authenticate: Bearer error="invalid_token"`. A miss on the security-open login route still gives 200.
  - **Unresolvable stream cookie:** for both stream routes, an outage gives 503, an unexpected error gives 500, and a miss gives 401. If the permission check itself breaks (a context with no roles), the result is 500, not 401.
  - **Open stream recheck:** `stillSignedInViaCookie` returns `false` quietly, with no warning, when the session was refused. When `stillSignedInViaCookie` or `stillHoldsRuleViaCookie` fails for another reason, it returns `false` and a `'Session recheck failed'` warning is expected.

## Relationships
- `@kernel/authentication`: supplies `registerAuthResolver`, which is how the test injects its fake resolver.
- `@kernel/middlewares/authorizations`: the code under test. It supplies `getAuth`, `isAuth`, `requireSessionViaCookie`, `requirePermissionViaCookie`, `stillSignedInViaCookie` and `stillHoldsRuleViaCookie`.
- `@app/error-handling`: supplies `handleUncaughtError`, the real handler that maps errors to 500 or 503.
- `@infrastructure/adapters/logger`: its `logger` is spied on (`warn`) to check that a refused session logs nothing and that other recheck failures log `'Session recheck failed'` with the error.
- `tests/support/callers`: supplies `asCustomer('user-1')`, used to build the session context for the open-stream tests.

## Notes
- The first line is `// requires-module: observability`, a marker comment. This file does not say how it is consumed.
- `cookieParser()` is mounted after the bearer routes and before the stream routes, so only the stream routes see parsed cookies.
- The stream tests send the cookie `__Host-session=stream.token`.
- `request.sessionRecheck` is overwritten directly in the recheck tests to simulate a revoked session or an outage.
- `logger.warn` is spied on with `jest.spyOn(...).mockImplementation` but never restored in this file. `beforeEach` resets only `fromBearer` and `watchCookie`, and only in the first two describe blocks.
