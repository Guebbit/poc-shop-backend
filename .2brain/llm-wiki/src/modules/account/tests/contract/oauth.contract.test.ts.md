---
source: src/modules/account/tests/contract/oauth.contract.test.ts
source_sha256: 60a08b2b30139e7fa56b7c2689f74f2b37c41fb62573551139635a5cc6ded622
context_sha256: 674cd458c0604ee3d82af75541ef761371086c5f97dd748dc4cafcc072eacbce
generated_at: 2026-12-14T11:45:01.882659+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/oauth.contract.test.ts

## Purpose
Contract tests for the OAuth surface. They run the full start → callback round trip through a `fake` provider against the real routes, the real CSRF/PKCE cookies and a real database. This is the same path a Cypress spec walks in a browser. `GET /config` provider listing is covered separately in `tests/contract/config.contract.test.ts`.

## Key elements
- **`setupTestDb()`** and an `afterEach` that restores real timers.
- **`unverifiedOAuthProvider`**: a copy of `fakeOAuthProvider` named `fake-unverified`. Its `exchangeCode` returns `emailVerified: false`.
- **`beforeAll`**: registers `fake` and `fake-unverified` through `registerOAuthProvider`. Production seeds no such entries, so the suite adds them itself.
- **`attemptCookies(start)`**: builds one `Cookie` header from a start response's `__Host-oauth_state` and `__Host-oauth_verifier` cookies. Both are needed to redeem a callback.
- **`describe('GET /account/oauth/:provider')`** covers:
  - 404 problem+json for an unknown provider.
  - A 302 to the callback URL, setting the state and verifier cookies (Max-Age=300, HttpOnly, SameSite=Lax).
  - Saving a same-origin `continue` (query and hash kept) and a valid `locale` as their own cookies.
  - Dropping a `locale` that is not a tag.
  - Dropping an invalid `continue`: protocol-relative, absolute URL, no leading slash, or dot segments resolving to a protocol-relative address.
- **`describe('GET /account/oauth/:provider/callback')`** covers:
  - 404 for an unknown provider.
  - 400 when the state cookie is missing, mismatched or the verifier is missing. The state cookie is cleared even on failure.
  - Planted unprefixed `oauth_state` and `oauth_verifier` cookies are ignored.
  - A successful round trip: 302 to `http://localhost:8080/oauth/callback`, `__Host-session`, `isAuth` and `__Host-device` cookies set, and a verified user created. The user carries `termsAcceptedAt` and `termsVersion` `'1'`.
  - State and verifier cookies cleared after success.
  - An unverified provider email redirects with `error=email_unverified` and no session.
  - Banned or soft-deleted linked accounts redirect with `error=provider_error` and no session.
  - A saved `continue` and a saved `locale` are carried into the frontend redirect, and their cookies are cleared.
- `fakeLogin(...)` is called in several tests but defined beyond the visible portion of the file.

## Relationships
- `scenarios/support/doubles/account/oauth-fake.ts`: supplies `fakeOAuthProvider`, which the suite registers and wraps.
- `src/modules/account/oauth/providers/index.ts`: supplies `registerOAuthProvider`, used to add the fake providers.
- `src/modules/account/tests/contract/support.ts`: supplies `claimedAmr`.
- `src/modules/account/tests/factories.ts`: supplies `mintSession`.
- `src/modules/users/tests/factories.ts`: supplies `createUser` and `userRepository`. The suite uses them to seed accounts, link OAuth accounts via `linkOAuthAccount`, and look up the created user.
- `src/modules/users/repository.ts`: reached through `userRepository`.
- `tests/support/contract.ts`: imported for its side effects (`@tests/contract`).
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/http.ts`: provides `api`, `bearerForCookie` and `staleBearerFor`.
- `tests/support/cookies.ts`: provides `setCookie` and `cookieHeader`.
- `tests/support/totp.ts`: provides `codeFor`.
- `tests/support/api.ts`: a graph neighbor, but nothing in the visible portion of the file shows how it is used.

## Notes
- All state and verifier cookies use the `__Host-` prefix. A test asserts that unprefixed lookalikes are ignored.
- The verifier-missing test checks that the handler fails closed rather than redeeming the code without PKCE.
- Banned and soft-deleted accounts get the same `provider_error` redirect, so the caller learns nothing about account state.
- Some imports (`bearerForCookie`, `staleBearerFor`, `codeFor`, `mintSession`, `claimedAmr`) are not used in the visible portion. They are probably used by later tests in the file.
