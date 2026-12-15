---
source: src/modules/account/oauth/providers/index.ts
source_sha256: cb99d74ebebfc6c596e6e84460a7aa5010f31cf2c3f132476c15a9fed8fa127e
context_sha256: 160ec193a7e09655cb2f8204fe8c3cd3072991ee0cc079233588e07c005ec45a
generated_at: 2026-12-15T06:09:00.353625+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/oauth/providers/index.ts

## Purpose
The OAuth provider registry for the account module. Unlike a module with a single active provider, several OAuth providers can be enabled at once. This file therefore reports which providers are configured right now instead of memoising one. Each registry entry is a factory closure that is re-checked on every call. A provider becomes available as soon as its env vars are set, with no restart and no stale value computed at import time.

## Key elements
- `OAuthProviderFactory` (internal type): `() => OAuthProvider | undefined`. It is a factory because "configured" can change between calls.
- `registry`: built with `createProviderRegistry`. It is seeded with `google` and `github`, and each factory returns its provider only if `isOAuthProviderConfigured(name)` is true.
- `registerOAuthProvider(name, factory)`: adds or overrides an implementation without editing this file. A live deployment uses it to add a provider, and tests use it to override one.
- `enabledProviders()`: returns the names whose factory currently yields a provider. This is the list that `oauthProviders` on `GET /config` reports. It is empty if no keys are set.
- `resolveOAuthProvider(name)`: returns the named provider only if it is enabled, otherwise `undefined`.

## Relationships
- Builds on `@infrastructure/runtime/provider-registry` (`createProviderRegistry`) for registration, name listing and resolution.
- Imports `googleOAuthProvider` from `./google` and `githubOAuthProvider` from `./github`. Both implement the `OAuthProvider` type from `./port`.
- Uses `isOAuthProviderConfigured` from `../config` to decide whether each seeded provider is enabled.
- The `get-oauth-start`, `get-oauth-callback` and `post-oauth-link-start` controllers resolve providers by route name. `public-config.ts` presumably reads `enabledProviders()` for `GET /config`.
- `scenarios/support/doubles/account/development.ts` is where the `fake` test double is registered through `registerOAuthProvider`. The file's doc comment attributes this to the development doubles.
- The account contract and integration tests (oauth, login-paths, auth-races, login-restore, session-modes) are graph neighbors. They presumably exercise it through the controllers and the registration hook.

## Notes
- `fake` is deliberately not seeded here. It is a test double that lives outside `src/`, and the development doubles register it.
- An unconfigured provider behaves as if its route does not exist. The doc comment says the controller then returns a 404, so a missing provider fails loudly instead of silently misbehaving.
- Because `enabledProviders` and `resolveOAuthProvider` call the factories on every use, don't cache their results across calls.
