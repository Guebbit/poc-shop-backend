---
source: src/modules/observability/tests/integration/events-auth.test.ts
source_sha256: d9241afcf9dc489c11d68c0ec10bf1623078954779921108d674c1f979922f6a
context_sha256: 63701913fafb9b5458eb6ed444291ba51642b8b54968c3d5464cbd9ebc83f61b
generated_at: 2026-12-14T13:15:43.612374+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/integration/events-auth.test.ts

## Purpose
Integration tests for the session-cookie authentication of `GET /observability/events`, the event stream. `EventSource` cannot set request headers, so the stream authenticates with the `__Host-session=` cookie. The tests check that forged and revoked cookies are refused. They also check that an already-open stream keeps working across a refresh rotation and closes once its session family is revoked.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `signIn(role)`: creates an admin or plain user and logs in through the real route with `loginCompleting`. It returns the user and the `__Host-session=` cookie from `Set-Cookie`.
- `describe('GET /observability/events')`:
  - A forged cookie (`not-a-real-token`) returns 401.
  - A validly signed token whose session was dropped with `dropAllSessions` returns 401. The comment says signature alone is not enough, because `verifyRefreshToken` also requires a live session row.
- `describe('the recheck of an open stream')`:
  - Uses the action and subject `read` / `ObservabilitySnapshot`.
  - Sets `NODE_CORS_ORIGIN` to `https://app.example` in `beforeEach`.
  - `connect(cookie)` builds a small Express app with `cookieParser` and the real `requirePermissionViaCookie` guard. It captures the admitted request, which stands in for the request the stream would recheck.
  - "stays open across a refresh rotation": after `POST /account/refresh` with the cookie and an `Origin` header, `stillHoldsRuleViaCookie` resolves `true`.
  - "closes once its session family is revoked": after `dropAllSessions`, `stillHoldsRuleViaCookie` resolves `false`.

## Relationships
- `@kernel/middlewares/authorizations` (`src/kernel/middlewares/authorizations.ts`): supplies `requirePermissionViaCookie` and `stillHoldsRuleViaCookie`, the guard and recheck under test.
- `@modules/users/tests/factories`: supplies `createUser`, `createAdminUser` and `PLAIN_PASSWORD`.
- `@modules/account/tests/factories`: supplies `dropAllSessions`, which revokes sessions directly.
- `@tests/http` (`tests/support/http.ts`): supplies `api()` and `loginCompleting`. The `api()` helper's source file is not shown here.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): supplies `setupTestDb`.
- `@tests/environment` (`tests/support/environment.ts`): supplies `setEnvironment`.
- `tests/support/api.ts` is a graph neighbor, but the file does not import it directly.

## Notes
- Sessions are revoked through `dropAllSessions` instead of `DELETE /account/sessions`, because that route needs a bearer token this test does not have.
- The recheck test follows the session's family rather than the superseded cookie value. The comment gives the recheck interval as 30 seconds, but the test calls `stillHoldsRuleViaCookie` directly and does not wait for a timer.
- `signIn` finds the cookie by the `__Host-session=` prefix. Its doc comment calls it the `jwt` refresh cookie.
