---
source: tests/unit/scenarios/oauth-providers.test.ts
<<<<<<< HEAD
source_sha256: caec2aefc4750b6ade850f6eaf96810087dd7491f0ada6fffaefc107dedaf31b
context_sha256: 5d0b540f54a8b4fad881f7d72def39b02d3e93dfd5b66d3a0e6209e7e9e6f093
generated_at: 2026-12-14T16:35:32.626146+00:00
=======
source_sha256: 4148816e1437aaf4b694d3e41572067754342c6fde286b311af1eb632ca26d5f
context_sha256: 5d0b540f54a8b4fad881f7d72def39b02d3e93dfd5b66d3a0e6209e7e9e6f093
generated_at: 2026-12-19T06:36:43.365129+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/oauth-providers.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Unit tests for which OAuth providers are available through the registry (`enabledProviders` / `resolveOAuthProvider`), and for the behavior of the `fake` development double. Google and GitHub token-exchange parsing is tested in separate files. This file covers only which providers show up and how the fake behaves.

## Key elements
- `OAUTH_ENV_KEYS`: the four Google and GitHub client id and secret env vars. They are passed to `withoutEnvironmentInThisFile` so each test starts without them.
- `callbackWith(code)`: builds the callback URL (`https://api.test/callback?code=…&state=the-state`) that a provider's `exchangeCode` receives.
- `describe('the OAuth provider registry')`:
  - With no credentials and nothing registered, nothing is enabled and `google`, `github` and `fake` all resolve to `undefined`.
  - Google is listed only once both its client id and secret are set.
  - GitHub is listed independently of Google.
  - `fake` is listed once something registers it, with no credentials needed.
  - An unknown name such as `facebook` resolves to `undefined` and does not throw.
  - `afterEach` re-registers `fake` with a factory that returns `undefined`.
- `describe('fakeOAuthProvider')`:
  - `authorizeUrl` returns the callback URL directly, with `code=${FAKE_OAUTH_CODE}.<challenge>` and the `state`.
  - A real round trip (`generateCodeVerifier` → `codeChallengeOf` → `authorizeUrl` → `exchangeCode`) yields an identity with `emailVerified: true` and a non-empty `providerId` and `email`.
  - `exchangeCode` rejects an unrecognised code (`/unrecognised code/`).
  - `exchangeCode` rejects a verifier that doesn't match the challenge (`/PKCE verifier/`).

## Relationships
- `src/modules/account/oauth/providers/index.ts`: provides `enabledProviders`, `resolveOAuthProvider` and `registerOAuthProvider`, which are the registry under test.
- `scenarios/support/doubles/account/oauth-fake.ts`: provides `fakeOAuthProvider` and `FAKE_OAUTH_CODE`, the fake under test.
- `src/modules/account/oauth/state.ts`: provides `generateCodeVerifier` and `codeChallengeOf`, used to build valid and mismatched PKCE pairs.
- `tests/support/environment.ts`: provides `setEnvironment` and `withoutEnvironmentInThisFile` for controlling the credential env vars.

## Notes
- The registry is module-level and has no unregister. The `afterEach` therefore registers a factory that returns `undefined`, which `enabledProviders` skips, to remove `fake` between tests.
- Production never registers `fake`. Only the development doubles (`scenarios/support/development-doubles.ts`) do, and the test imitates that by calling `registerOAuthProvider('fake', ...)` itself.
- The fake's authorize URL embeds the PKCE challenge in the code. That is how `exchangeCode` can check the verifier without any network call.
>>>>>>> core
