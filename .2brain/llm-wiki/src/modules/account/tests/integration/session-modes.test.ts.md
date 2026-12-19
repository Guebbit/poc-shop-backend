---
source: src/modules/account/tests/integration/session-modes.test.ts
source_sha256: e2be72a30d1d7ec00bf34c396aaf42f95fa5a1c042886d41ef7c0d0fd64eea97
context_sha256: 23fed8dba73ea613fec86f1ba8a91fe4a27b2ccbd2682276d82517a305d41fd2
generated_at: 2026-12-19T11:18:27.011960+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/session-modes.test.ts

## Purpose
Integration tests for the two ways an account stays signed in (`jwt` and `cookie` session modes), driven through the real HTTP routes. A shared block runs under both `NODE_SESSION_MODE` values and asserts the same behavior in each, which is the strategy port's promise. Further blocks cover mode-specific behavior and the rule that a session belongs to the mode that issued it. The header lists the coverage: login and "remember me" tiers, logout, logout everywhere, revoking one session, password change or reset, step-up, 2FA login, arming a factor, and provider login. The `cookie` mode adds the origin check, `ses_…` bearers, id renewal and the use stamp. The `jwt` mode covers the access/refresh pair. The header points to `docs/understand/sessions.md#which-one-to-pick`.

## Key elements
- `setupTestDb()` and a `beforeAll` that registers the `fake` OAuth provider with `registerOAuthProvider('fake', …)`. Production never registers that provider.
- `FRONTEND` (`https://app.example`): the only allowed origin. `beforeEach` sets `NODE_CORS_ORIGIN` to it and `NODE_MAIL_TRANSPORT` to `outbox`.
- `MODES`: `['jwt', 'cookie']`. `describe.each(MODES)('sessions in %s mode')` sets `NODE_SESSION_MODE` per mode.
- `logIn(email, body)`: `POST /account/login` with an `Origin` header and the plain test password.
- `signIn(email, mode)`: logs in and returns a `SignedIn` of `{ response, headers, cookie }`. In `jwt` mode the headers carry a Bearer access token plus the `__Host-session` refresh cookie. In `cookie` mode they carry the cookie alone.
- `account(mode, email)`: creates a verified `customer` user and signs it in.
- `statusOfSession` and `statusOfCredential`: report whether a session is still alive. `cookie` mode uses `GET /account` and `jwt` mode uses `POST /account/refresh`. The access token is not used because it is stateless and outlives the session.
- `statusOfBearer` and `statusOfCookie`: the status `GET /account` returns for a `ses_…` bearer or a bare cookie.
- `sessionsOf(headers)` and `ownSessionId(headers)`: read `GET /account/sessions` and find the entry marked `current`.
- `keepAlive(session, mode)`: uses the session the way each mode keeps it alive and returns the headers to use afterwards. It does a `GET /account` in `cookie` mode and a refresh in `jwt` mode.
- `eventually(read)`: polls up to 40 times at 50 ms for a write that lands after the response.
- `TIERS`: short = 86,400 s, medium = 604,800 s, long = 2,592,000 s.
- `maxAgeOf(line)` and `clears(line)`: parse a `Set-Cookie` line for `Max-Age`, or detect a 1970 expiry.
- `armTotp(headers)`: runs TOTP setup and confirm with a current code (`codeFor`). It returns the confirm response and the secret.
- `claimedBy(cookie)`: reads the `amr` claim from the refresh JWT via `decodeJwt` in `jwt` mode, or from the session row in `cookie` mode (`ses_` ids are opaque).
- `oauthLogin()`: a full start → callback round trip through the `fake` provider, forwarding the `__Host-oauth_state` and `__Host-oauth_verifier` cookies.
- Shared tests visible in the excerpt: `GET /config` reports `session.mode`, `lifetimeSeconds` and `staffLifetimeSeconds` (86,400) with no credential. A login starts an authenticated session. The sessions list holds one entry marked `current`. `createdAt` matches the row's `startedAt`. The credential never appears in the list or the database.

## Relationships
- **Test helpers** (`@tests/*`): `api`, `setupTestDb`, `setEnvironment`, the clock helpers, the cookie helpers, `asStub` and `codeFor`.
- `scenarios/support/doubles/account/oauth-fake.ts`: supplies `fakeOAuthProvider`, which is registered through `oauth/providers`.
- `src/modules/users/tests/factories.ts`: supplies `createUser`, `userRepository`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD`.
- `src/modules/users/friends/account.ts`: supplies `accountUserService`.
- `src/modules/account/tests/factories.ts`: supplies `plantToken`, `sessionRowFor` and `sessionRowsOf` for inspecting and seeding session rows.
- `src/modules/account/repository.ts` (`sessionRepository`) and `src/modules/account/services/index.ts` (`accountService`): the account module's persistence and service layer.
- `src/modules/account/session/strategy.ts`: supplies `activeStrategy` and the `SessionRequest` type.
- `src/modules/account/session/mint-guard.ts`: supplies `SecondFactorRequiredError`.
- `src/modules/account/session/config.ts` and `src/modules/account/session/key-ring.ts`: supply `getAccessTokenRing`, `getRefreshTokenAudience` and `keyId`, used with `jose`'s `SignJWT` and `decodeJwt` to build and read tokens.
- `src/modules/account/oauth/providers/index.ts`: supplies `registerOAuthProvider`.
- `src/infrastructure/security/hash-token.ts`: supplies `hashToken`.
- `src/modules/account/session/account-view.ts`, `src/modules/users/repository.ts` and `src/modules/account/tests/unit/family-liveness.test.ts` are graph neighbors, but the visible excerpt shows no direct use of them.

## Notes
- Because the access token is stateless, liveness is checked through the refresh path (`jwt`) or `GET /account` (`cookie`). The helper comments say a revocation ends the way to get a next token, not the access token itself.
- `cookie`-mode writes check `Origin`, so write helpers send `Origin: FRONTEND`.
- `logIn` sends no transport, so `cookie` mode answers with a cookie.
- Credentials are cookie-borne: the session cookie is `__Host-session` in both modes.
