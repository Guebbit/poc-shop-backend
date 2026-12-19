---
source: src/modules/account/tests/integration/session-modes.test.ts
source_sha256: e2be72a30d1d7ec00bf34c396aaf42f95fa5a1c042886d41ef7c0d0fd64eea97
<<<<<<< HEAD
context_sha256: 23fed8dba73ea613fec86f1ba8a91fe4a27b2ccbd2682276d82517a305d41fd2
generated_at: 2026-12-14T11:54:48.051912+00:00
=======
context_sha256: 221cc061e4ffc9ef448390de36c9f4193991a865b875eb0baf1c6c49d911f15e
generated_at: 2026-12-19T06:20:22.421143+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/session-modes.test.ts

## Purpose
<<<<<<< HEAD
Integration test that drives the real account routes under both `NODE_SESSION_MODE` values (`jwt` and `cookie`). It checks that the session strategy port behaves the same in each mode, and it also covers the behaviors specific to each mode. Its header comment points to `docs/understand/sessions.md#which-one-to-pick`.

Coverage, per the module header:
- **Both modes:** login and the "remember me" tiers, logout, logout everywhere, revoking one session, password change or reset, step-up, 2FA login, arming a factor, and provider login.
- **`cookie` only:** the origin check, `ses_…` bearers end to end, id renewal, and the use stamp.
- **`jwt` only:** the access/refresh pair.
- **Switching modes:** a session belongs to the mode that issued it, and neither half crosses over.

## Key elements
- `setupTestDb()`, plus a `beforeAll` that registers the `fake` OAuth provider. Production never registers it.
- `beforeEach` sets `NODE_CORS_ORIGIN` to `FRONTEND` (`https://app.example`) and `NODE_MAIL_TRANSPORT` to `outbox`.
- `MODES`: `['jwt', 'cookie']`. `describe.each(MODES)` sets `NODE_SESSION_MODE` per mode.
- `logIn(email, body)`: `POST /account/login` with an `Origin` header, as a browser would send it.
- `signIn(email, mode)`: returns a `SignedIn` object with the response, the headers, and the cookie.
  - In `jwt` mode the headers hold a Bearer access token plus the `__Host-session` refresh cookie.
  - In `cookie` mode the headers hold the cookie only.
- `account(mode, email)`: creates a verified customer user and signs it in.
- `statusOfSession` and `statusOfCredential`: report whether a session is still alive. They call `GET /account` in `cookie` mode and `POST /account/refresh` in `jwt` mode. They deliberately avoid the stateless access token.
- `statusOfBearer`, `statusOfCookie`, `ownSessionId`, `sessionsOf`: helpers built on `GET /account` and `GET /account/sessions`.
- `eventually(read)`: polls up to 40 times at 50 ms for a write that lands after the response.
- `keepAlive(session, mode)`: uses a session the way each mode keeps it alive. `cookie` mode calls `GET /account`. `jwt` mode refreshes and returns new headers.
- `TIERS`: the short, medium, and long tiers with their default lifetimes (86,400, 604,800, and 2,592,000 seconds).
- `maxAgeOf` and `clears`: parse `Set-Cookie` lines for `Max-Age` and for a 1970 expiry.
- `armTotp(headers)`: runs TOTP setup and confirm with a current code and returns `{ confirm, secret }`.
- `claimedBy(cookie)`: reads the `amr` claim. In `jwt` mode it decodes the refresh JWT with `decodeJwt`. In `cookie` mode it reads the `amr` field from the session row.
- `oauthLogin()`: runs a full start-to-callback round trip through the `fake` provider.
- The first shared tests assert that:
  - `/config` reports the mode, `lifetimeSeconds`, and `staffLifetimeSeconds`.
  - A login starts an authenticated session.
  - The session list has one entry marked `current`.
=======
Integration test suite that drives the real account routes under both session strategies (`NODE_SESSION_MODE` = `jwt` or `cookie`). A shared `describe.each(MODES)` block asserts the same behavior in each mode, which is the strategy port's promise. The file header says further blocks cover cookie-only behavior (origin check, `ses_…` bearers, id renewal, use stamp), jwt-only behavior (access/refresh pair), and mode switching (a session belongs to the mode that issued it). Behaviors covered across both modes include login and its "remember me" tiers, logout, logout everywhere, revoking one session, password change or reset, step-up, 2FA login, arming a factor, and provider login.

## Key elements
- `MODES`: `['jwt', 'cookie']`, the modes the shared block iterates over.
- `FRONTEND`: the single allowed origin (`https://app.example`). `beforeEach` sets it as `NODE_CORS_ORIGIN` and sets `NODE_MAIL_TRANSPORT` to `outbox`.
- `beforeAll`: registers the `fake` OAuth provider with `registerOAuthProvider`, because production never registers it.
- `logIn(email, body)`: `POST /account/login` with the `Origin` header, as a browser sends it.
- `signIn(email, mode)`: logs in and returns a `SignedIn` (`response`, `headers`, `cookie`). In `jwt` mode the headers carry a Bearer access token plus the refresh cookie. In `cookie` mode they carry the cookie alone. The cookie name is `__Host-session`.
- `account(mode, email)`: creates a verified customer user and signs it in.
- `statusOfSession` / `statusOfCredential`: check whether a session is still alive. They use `GET /account` in `cookie` mode and `POST /account/refresh` in `jwt` mode, not the stateless access token.
- `statusOfBearer` / `statusOfCookie`: the status `GET /account` returns for a `ses_…` id sent as a bearer, or for a bare cookie.
- `sessionsOf(headers)` / `ownSessionId(headers)`: read `GET /account/sessions` and pick the entry marked `current`.
- `keepAlive(session, mode)`: uses the session the way each mode keeps one alive. It does a `GET /account` in `cookie` mode and a refresh in `jwt` mode, and returns the headers to use afterwards.
- `eventually(read)`: polls up to 40 times at 50 ms intervals for a write that lands after the response.
- `TIERS`: the short/medium/long "remember me" tiers with default lifetimes of 86,400, 604,800 and 2,592,000 seconds.
- `maxAgeOf` / `clears`: parse `Max-Age` and detect a cookie-clearing expiry (1970) in a `Set-Cookie` line.
- `armTotp(headers)`: runs TOTP setup and confirm, using a code from `codeFor`. It returns the confirm response and the secret.
- `claimedBy(cookie)`: reads the `amr` claim. In `jwt` mode it decodes the refresh token without verifying it. In `cookie` mode it reads the session row.
- `oauthLogin()`: a full start → callback round trip through the `fake` provider, carrying the `__Host-oauth_state` and `__Host-oauth_verifier` cookies.
- Shared-block tests visible in the excerpt:
  - `GET /config` reports the mode and lifetimes (`staffLifetimeSeconds` is 86,400).
  - A login authenticates the next request.
  - The session list has one entry, marked current.
>>>>>>> core
  - `createdAt` matches the row's `startedAt`.
  - The credential never appears in the list or the database.

## Relationships
<<<<<<< HEAD
- **Test support:** `scenarios/support/doubles/account/oauth-fake.ts` supplies `fakeOAuthProvider`, which is registered through `src/modules/account/oauth/providers/index.ts`. `src/modules/account/tests/factories.ts` supplies `plantToken`, `sessionRowFor`, and `sessionRowsOf`. `src/modules/users/tests/factories.ts` supplies `createUser`, `userRepository`, and the password constants.
- **Code under test:** the repositories (`src/modules/account/repository.ts` for sessions, `src/modules/users/repository.ts` for users), `accountService` from `src/modules/account/services/index.ts`, `accountUserService` from `src/modules/users/friends/account.ts`, and `hashToken` from `src/infrastructure/security/hash-token.ts`.
- **Session internals:** it imports `activeStrategy` and `SessionRequest` from `src/modules/account/session/strategy.ts`. It imports `SecondFactorRequiredError` from `src/modules/account/session/mint-guard.ts`. It imports `getAccessTokenRing` and `getRefreshTokenAudience` from `src/modules/account/session/config.ts`, and `keyId` from `src/modules/account/session/key-ring.ts`. These imports are used to sign and inspect tokens, with `SignJWT` from jose. Several of them are used past the visible part of the file.
- **Not visible in the shown part:** `src/modules/account/session/account-view.ts` and `src/modules/account/tests/unit/family-liveness.test.ts` are graph neighbors. The visible code shows no direct use of either.

## Notes
- The access token is stateless. For up to ten minutes it outlives the session it came from. A revocation ends the ability to get a next token, not the current one. Because of this, liveness checks use the refresh or `GET /account` path.
- In `cookie` mode, writes check `Origin`, so helpers send `Origin: FRONTEND`. `logIn` sends no transport, so `cookie` mode answers with a cookie.
- `claimedBy` treats a credential starting with `ses_` as an opaque id. Its claims live only in the database.
- The `jose` decode is unverified. The tests only read back what the app itself signed.
=======
- `@tests/*` helpers: `api`, `setupTestDb`, `setEnvironment`, the clock helpers (`freezeDate`/`advanceDate`), cookie helpers, `asStub`, and `codeFor` (TOTP). `api()` is exported from `tests/support/api.ts`.
- `scenarios/support/doubles/account/oauth-fake.ts`: supplies `fakeOAuthProvider`, which `oauth/providers` registers under `fake`.
- `modules/users/tests/factories` and `modules/users/friends/account`: supply `createUser`, `userRepository`, the password constants and `accountUserService`.
- `../factories`: supplies `plantToken`, `sessionRowFor` and `sessionRowsOf` for inspecting or seeding session rows.
- `../../repository` (`sessionRepository`) and `../../services` (`accountService`): imported for direct data and service access.
- `session/strategy`: `activeStrategy` and the `SessionRequest` type.
- `session/mint-guard`: `SecondFactorRequiredError`.
- `session/config`: `getAccessTokenRing` and `getRefreshTokenAudience`.
- `session/key-ring`: `keyId`.
- `infrastructure/security/hash-token`: `hashToken`.
- `jose` (`SignJWT`, `decodeJwt`) and the `Response` type from `express`.
- `src/modules/account/tests/unit/family-liveness.test.ts` is the unit-level counterpart. This file's visible code makes no direct call to it.

## Notes
- The header links to `docs/understand/sessions.md#which-one-to-pick`.
- The access token is stateless. It can outlive its session for up to ten minutes, and past the epoch within the second a revocation lands in. Liveness checks therefore go through the cookie or refresh path, because a revocation ends the way to get a next token.
- In `cookie` mode the session id is opaque, so claims such as `amr` can only be read from the database row. `cookie`-mode writes check `Origin`, which is why helpers add it.
- `logIn` sends no transport header, so `cookie` mode answers with a cookie.
>>>>>>> core
