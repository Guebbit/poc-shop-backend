---
source: src/modules/account/tests/contract/session-view.contract.test.ts
source_sha256: d147e28768c13746bda9546e96caafa87c6c2855ffdcce658c0610991e4f2d22
context_sha256: 28aef60a36d139eab40af47fb972ff594b3f665a0a3d3c92d2267d24f5963a7e
generated_at: 2026-12-14T11:45:25.315516+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/session-view.contract.test.ts

## Purpose
Contract tests that check what session responses carry. A password sign-in returns the account view (account, abilities, idle clock). A token refresh returns the abilities. Each test asserts that the abilities match the ones `GET /account` publishes, so there is one rule set no matter how the client gets it.

## Key elements
- `signIn(email)`: helper that POSTs `/account/login` with the factory password and expects 200.
- `describe('a password sign-in')`:
  - The response includes `account` with `id`, `email`, non-empty `abilities.tenant`, no `abilities.subjects`, and a string `activity.lastActiveAt`.
  - A staff (`editor`) sign-in has `idleTimeoutSeconds` and `idleRemainingSeconds` of 1800 and `lifetimeRemainingSeconds` of 86,400. The latter is the `NODE_SESSION_LIFETIME_STAFF` default.
  - A customer's `activity` omits `idleRemainingSeconds` and `lifetimeRemainingSeconds`.
  - The login `abilities` equal those from a following `GET /account`. The credential is a bearer token in `jwt` mode, or the `__Host-session` cookie otherwise.
  - A wrong password returns 401 with no `account` in the body.
- `describe('a token refresh')`: `POST /account/refresh` returns the same abilities as the login in `jwt` mode. In `cookie` mode it returns 404 with no abilities.
- `describe('a sign-in with a module's part')`: registers a part through `setAccountViews` that adds `purchaseHold`. It asserts that `purchaseHold` appears in `login.body.account`. An `afterEach` resets the parts with `setAccountViews([])`.

## Relationships
- `src/modules/account/session/account-view.ts`: provides `setAccountViews`, which the part test uses to inject a view contributor.
- `src/modules/account/session/config.ts`: provides `getSessionMode()`, which decides the refresh test's expected status (404 or 200).
- `src/modules/users/tests/factories.ts`: provides `createUser` and `PLAIN_PASSWORD` for seeding users, with an optional role such as `'editor'`.
- `tests/support/contract.ts`: imported as `@tests/contract` for its side effects.
- `tests/support/setup-test-db.ts`: `setupTestDb` sets up the database.
- `tests/support/http.ts`: provides `api`, the HTTP client.
- `tests/support/cookies.ts`: provides `cookieHeader`, which builds the cookie header from a login response.
- `tests/support/api.ts`: listed as a neighbor, but this file does not import it directly.

## Notes
- The tests adapt to the deployment's session mode. A cookie deployment has no refresh endpoint, so the refresh test expects 404.
- The staff clock values assume a brand-new session, so nothing has been used up yet.
- Always reset the account-view parts after a test that sets them, as the `afterEach` here does.
