---
source: scenarios/support/doubles/account/oauth-fake.ts
source_sha256: 4cb56e07ccd86ffe9c7a420ae611b331e527af4c8787f59dc31eb505dee391d6
context_sha256: 2fac68f9d5c4c50a223fdcd64bb8a8fa13d641c9ee94dbf1ada4cdbbc08556f9
generated_at: 2026-12-14T10:08:58.025297+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/doubles/account/oauth-fake.ts

## Purpose
A test double for an OAuth identity provider. It makes no network call and shows no consent screen. It lets Cypress specs, the development doubles and tests exercise the real OAuth login flow end to end without leaving the app. It is never registered by production code.

## Key elements
- `FAKE_OAUTH_CODE` (`'fake-oauth-code'`): the prefix every fake `code` starts with. `exchangeCode` rejects any other prefix.
- `FAKE_IDENTITY` (module-private): the fixed, already-verified identity every fake login resolves to. It has `providerId` `fake-oauth-subject`, email `oauth.demo@example.com`, `emailVerified: true`, name `OAuth Demo` and no image.
- `fakeOAuthProvider`: an `OAuthProvider` named `'fake'`.
  - `authorizeUrl(state, redirectUri, codeChallenge)` returns the callback URL directly, with `code=fake-oauth-code.<challenge>` and the URL-encoded `state`.
  - `exchangeCode(callbackUrl, { codeVerifier })` splits `code` into the fixed part and the challenge. It rejects if the prefix or challenge is missing, or if `codeChallengeOf(codeVerifier)` doesn't match the challenge. Otherwise it resolves to `FAKE_IDENTITY`.

## Relationships
- Implements the `OAuthProvider` port from `src/modules/account/oauth/providers/port.ts`.
- Imports `codeChallengeOf` from `src/modules/account/oauth/state.ts` to re-derive the PKCE challenge.
- `scenarios/support/doubles/account/development.ts` registers it in the OAuth registry for the demo profile.
- Some tests also use it. The likely candidates are the contract, integration and unit tests among the neighbors, for example `oauth.contract.test.ts`, `login-paths.contract.test.ts`, `auth-races.test.ts`, `login-restore.test.ts`, `session-modes.test.ts`, `social-login-with-a-second-factor.test.ts` and `oauth-providers.test.ts`. The file itself only says that tests "that need it" register it.

## Notes
- `state` goes through the real cookie round trip, so the CSRF check is genuinely exercised.
- The fake provider has no server-side store, so the PKCE challenge is carried inside `code` (`<fixed>.<challenge>`). `exchangeCode` then makes the same verifier check a real provider would, so a caller that sends a wrong verifier fails instead of passing silently.
- The callback controller treats `code` as opaque and only forwards it.
- `exchangeCode` splits `code` on `.` with a limit of 2 and takes the first two parts. This works because the challenge is base64url, which contains no `.`.
