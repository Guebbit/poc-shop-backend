---
source: tests/unit/scenarios/oauth-providers.test.ts
source_sha256: abc1be6d160d4bb00cfb17a3629b0ff1d2d8b1035debcaa3a7be4f9b57aa8e9b
context_sha256: 5d0b540f54a8b4fad881f7d72def39b02d3e93dfd5b66d3a0e6209e7e9e6f093
generated_at: 2026-12-19T12:46:47.256788+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/oauth-providers.test.ts

## Purpose
Unit tests for the OAuth provider registry (`src/modules/account/oauth/providers/index.ts`) and the `fake` development double. The registry tests cover which providers appear in `enabledProviders()`. The `fakeOAuthProvider` tests cover the double's authorize and exchange behavior. Google and GitHub token-exchange parsing is tested in separate files.

## Key elements
- `OAUTH_ENV_KEYS`: the four Google and GitHub client id/secret env vars. They are passed to `withoutEnvironmentInThisFile` so each test starts without them.
- `callbackWith(code)`: builds the callback `URL` (`https://api.test/callback?code=…&state=the-state`) that `exchangeCode` receives.
- `describe('the OAuth provider registry')`:
  - With no credentials, nothing is listed and `google`, `github` and `fake` all resolve to `undefined`.
  - Google is listed only when both its client id and secret are set.
  - GitHub is listed independently of Google.
  - `fake` is listed only after `registerOAuthProvider('fake', () => fakeOAuthProvider)` is called, and it needs no credentials.
  - An unrecognised name such as `facebook` resolves to `undefined` and does not throw.
- `describe('fakeOAuthProvider')`:
  - `authorizeUrl` returns the callback URL directly, with `code=${FAKE_OAUTH_CODE}.<challenge>` and the `state`.
  - A full round trip (`generateCodeVerifier`, then `codeChallengeOf`, `authorizeUrl` and `exchangeCode`) yields an identity with `emailVerified: true` and a truthy `providerId` and `email`.
  - A code other than the fixed one is rejected with `/unrecognised code/`.
  - A verifier that doesn't hash to the challenge is rejected with `/PKCE verifier/`.

## Relationships
- `scenarios/support/doubles/account/oauth-fake.ts`: supplies `fakeOAuthProvider` and `FAKE_OAUTH_CODE`, the subjects of the second `describe` block and of the `fake` registration test.
- `src/modules/account/oauth/providers/index.ts`: supplies `enabledProviders`, `resolveOAuthProvider` and `registerOAuthProvider`, which are exercised directly.
- `src/modules/account/oauth/state.ts`: supplies `generateCodeVerifier` and `codeChallengeOf`, used to build real PKCE verifier/challenge pairs.
- `tests/support/environment.ts`: supplies `setEnvironment` (sets the credential env vars) and `withoutEnvironmentInThisFile` (clears and restores them).

## Notes
- The registry is module-level and has no unregister function. `afterEach` re-registers `fake` with a factory that returns `undefined`, which `enabledProviders` skips, so `fake` doesn't leak into later tests.
- Per the in-file comment, production never registers `fake`. Only the development doubles (`scenarios/support/development-doubles.ts`) do, and the test reproduces that call by hand.
- The file's docblock compares it to `src/modules/payments/tests/unit/providers.test.ts`, which tests the single-active-provider registry for payments.
