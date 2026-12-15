---
source: src/modules/account/tests/integration/session-modes.test.ts
source_sha256: e2be72a30d1d7ec00bf34c396aaf42f95fa5a1c042886d41ef7c0d0fd64eea97
context_sha256: 23fed8dba73ea613fec86f1ba8a91fe4a27b2ccbd2682276d82517a305d41fd2
generated_at: 2026-12-14T11:54:48.051912+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/session-modes.test.ts

## Purpose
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
  - `createdAt` matches the row's `startedAt`.
  - The credential never appears in the list or the database.

## Relationships
- **Test support:** `scenarios/support/doubles/account/oauth-fake.ts` supplies `fakeOAuthProvider`, which is registered through `src/modules/account/oauth/providers/index.ts`. `src/modules/account/tests/factories.ts` supplies `plantToken`, `sessionRowFor`, and `sessionRowsOf`. `src/modules/users/tests/factories.ts` supplies `createUser`, `userRepository`, and the password constants.
- **Code under test:** the repositories (`src/modules/account/repository.ts` for sessions, `src/modules/users/repository.ts` for users), `accountService` from `src/modules/account/services/index.ts`, `accountUserService` from `src/modules/users/friends/account.ts`, and `hashToken` from `src/infrastructure/security/hash-token.ts`.
- **Session internals:** it imports `activeStrategy` and `SessionRequest` from `src/modules/account/session/strategy.ts`. It imports `SecondFactorRequiredError` from `src/modules/account/session/mint-guard.ts`. It imports `getAccessTokenRing` and `getRefreshTokenAudience` from `src/modules/account/session/config.ts`, and `keyId` from `src/modules/account/session/key-ring.ts`. These imports are used to sign and inspect tokens, with `SignJWT` from jose. Several of them are used past the visible part of the file.
- **Not visible in the shown part:** `src/modules/account/session/account-view.ts` and `src/modules/account/tests/unit/family-liveness.test.ts` are graph neighbors. The visible code shows no direct use of either.

## Notes
- The access token is stateless. For up to ten minutes it outlives the session it came from. A revocation ends the ability to get a next token, not the current one. Because of this, liveness checks use the refresh or `GET /account` path.
- In `cookie` mode, writes check `Origin`, so helpers send `Origin: FRONTEND`. `logIn` sends no transport, so `cookie` mode answers with a cookie.
- `claimedBy` treats a credential starting with `ses_` as an opaque id. Its claims live only in the database.
- The `jose` decode is unverified. The tests only read back what the app itself signed.
