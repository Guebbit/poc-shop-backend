---
source: tests/unit/scenarios/oauth-providers.test.ts
source_sha256: caec2aefc4750b6ade850f6eaf96810087dd7491f0ada6fffaefc107dedaf31b
context_sha256: 5d0b540f54a8b4fad881f7d72def39b02d3e93dfd5b66d3a0e6209e7e9e6f093
generated_at: 2026-12-14T16:35:32.626146+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/oauth-providers.test.ts

## Purpose
Unit tests for the OAuth provider registry and the `fake` OAuth double. The first half checks which providers are listed or resolvable (credential-gated Google/GitHub versus the registrable `fake`). The second half checks the fake provider's authorize/exchange round trip, including its PKCE behavior. Per-provider token-exchange parsing for Google/GitHub lives in other files.

## Key elements
- `OAUTH_ENV_KEYS`: the four Google/GitHub client ID and secret env vars. They are passed to `withoutEnvironmentInThisFile` so each test starts without them and they are restored afterward.
- `callbackWith(code)`: builds the callback `URL` (`https://api.test/callback?code=…&state=the-state`) that `exchangeCode` receives.
- `describe('the OAuth provider registry')`:
  - With no credentials and no registration, `enabledProviders()` is empty and `resolveOAuthProvider` returns `undefined` for google, github and fake.
  - Google is enabled only when both its client ID and secret are set.
  - GitHub is enabled independently of Google.
  - `fake` appears only after `registerOAuthProvider('fake', () => fakeOAuthProvider)`, and needs no credentials.
  - An unknown name such as `facebook` resolves to `undefined` instead of throwing.
- `describe('fakeOAuthProvider')`:
  - `authorizeUrl` returns the callback URL directly, with `code=${FAKE_OAUTH_CODE}.<challenge>` and the `state`.
  - A full round trip, using a real `generateCodeVerifier` and `codeChallengeOf`, yields an identity with `emailVerified: true` and truthy `providerId` and `email`.
  - A code other than the fixed one is rejected with an `unrecognised code` error.
  - A verifier that doesn't hash to the challenge is rejected with a `PKCE verifier` error.

## Relationships
- `src/modules/account/oauth/providers/index.ts`: supplies `enabledProviders`, `resolveOAuthProvider` and `registerOAuthProvider`, which are the registry under test.
- `scenarios/support/doubles/account/oauth-fake.ts`: supplies `fakeOAuthProvider` and `FAKE_OAUTH_CODE`.
- `src/modules/account/oauth/state.ts`: supplies `generateCodeVerifier` and `codeChallengeOf`, used to build real PKCE pairs.
- `tests/support/environment.ts`: supplies `setEnvironment` and `withoutEnvironmentInThisFile`, which control the credential env vars.

## Notes
- Production never registers `fake`. Only the development doubles do (`scenarios/support/development-doubles.ts`, per the in-file comment), so the test calls `registerOAuthProvider` itself to reproduce that.
- The `fake` tests assume it is absent at the start. The first registry test expects `resolveOAuthProvider('fake')` to be `undefined`, so test order and registry state matter. The file does not show the registry being reset after registration.
- The file's header says `src/modules/payments/tests/unit/providers.test.ts` answers the same "which providers show up" question for the single-active-provider payments registry.
