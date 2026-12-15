---
source: tests/support/http.ts
source_sha256: e6065fa8b51d807808a8cb764cf97aa5224bec5aa7903436c2946324a5928745
context_sha256: 3e26e9a19214771cf11ec85e1f7c4a63af0571b30d4dcc641e1798c80a6d2a34
generated_at: 2026-12-14T16:01:25.705511+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/http.ts

## Purpose
HTTP-level test harness. Unlike the unit suites, which call services and repositories directly, these helpers drive the app through routing, middleware, auth, serialization and the error handler, which is the only layer where a response can be compared to `openapi.yaml`. It creates real accounts and signs them in through `POST /account/login`, so tests hold a real session.

## Key elements
- `api`, `listen` — re-exported from `./api`. `api()` is the supertest entry point used by the other helpers.
- `authenticateAs(role = 'user' | 'admin')` — creates a verified user (`createUser({ verifiedAt }, 'customer')` or `createAdminUser`) and logs it in. Resolves to `{ user, token, bearer }`.
- `authenticateAsRole(role)` — same, but for an arbitrary tenant role name. The email and username are derived from the role (`${role}@example.com`), so several roles can be authenticated in one test. The `unverified` role gets no `verifiedAt`.
- `loginCompleting(email, password, body?, options?)` — `POST /account/login`. If the response is `200` with `mfaRequired: true`, it completes `POST /account/login/2fa` using a code from `withLoginCode`. By default it first calls `armStaffAuthenticator(email)`. `{ arm: false }` skips that.
- `loginBearer(email, password = PLAIN_PASSWORD, body?, options?)` — logs in with `transport: 'bearer'` and returns `Bearer <token>`. It reads `token` or `sessionToken` from the response. It throws if the login is refused or returns no credential.
- `bearerForCookie(cookie)` — turns a session cookie into a bearer. A `ses_…` value is used directly. Otherwise the cookie is treated as a refresh token and exchanged via `POST /account/refresh`.
- `staleBearerFor(user, tier)` — returns a bearer that is past the `'sensitive'` or `'critical'` step-up window but still usable. It freezes the clock, logs in with `remember: 'short'`, advances time by `reauthWindowSeconds(tier) + 1` seconds, then refreshes. It throws if no `__Host-session` cookie is set.
- `AuthenticatedTestUser` (internal interface) — the `{ user, token, bearer }` result shape.
- `authenticateUser` (internal) — the shared login round trip behind `authenticateAs` and `authenticateAsRole`.

## Relationships
- `src/kernel/config.ts` — supplies `reauthWindowSeconds`, which `staleBearerFor` uses to size the clock advance.
- Local support modules `./cookies`, `./clock`, `./authenticator`, `./api` provide cookie parsing, date freezing and advancing, staff authenticator arming and login codes, and the supertest client. `@modules/users/tests/factories` provides `createUser`, `createAdminUser` and `PLAIN_PASSWORD`.
- The account contract tests (`account-view`, `api`, `code-delivery`, `lifecycle`, `login-paths`, `oauth`, `reauth`, `session-view`, `shop`, `two-factor`), the contract `support.ts`, and the integration tests (`auth-events`, `auth-hardening`, `auth-races`) are the consumers. They use these helpers to obtain authenticated callers and bearers.

## Notes
- `createApp()` builds the mounted express app without starting a server, Mongo, Redis or a queue. The database comes from `setupTestDb()` (in-memory Mongo). Redis is optional, because a cache failure is treated as a miss.
- `loginBearer` works in both `jwt` and `cookie` session modes. `transport: 'bearer'` returns a `ses_…` id in cookie mode.
- `staleBearerFor` freezes the clock and does not restore it. Callers must call `jest.useRealTimers()` in an `afterEach`.
- `authenticateAs` yields a verified account. A test for unverified behaviour should build its own user with `createUser({}, 'unverified')`.
- Staff accounts are armed with an authenticator app by default, because their role grants nothing without one.
