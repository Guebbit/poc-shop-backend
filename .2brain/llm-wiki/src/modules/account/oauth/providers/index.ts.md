---
source: src/modules/account/oauth/providers/index.ts
generated_at: 2026-12-14T11:33:05.178580+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/oauth/providers/index.ts

## Purpose
The OAuth provider registry for the account module. Several providers can be enabled at once, so the file exposes "which providers are configured right now" instead of memoising a single active one. Each registry entry is a factory that is re-checked on every call. A provider therefore becomes available as soon as its env vars are set, with no stale cache.

## Key elements
- `OAuthProviderFactory` (type): `() => OAuthProvider | undefined`. It returns the provider if it is currently configured, and `undefined` if not.
- `registry` (internal): built with `createProviderRegistry`. It is seeded with `google` and `github`, and each factory gates on `isOAuthProviderConfigured(name)`.
- `registerOAuthProvider(name, factory)`: adds a provider, or overrides one in a test, without editing this file.
- `enabledProviders()`: returns the registered names whose factory currently yields a provider. `GET /config` reports this list as `oauthProviders`. It is empty when no keys are set.
- `resolveOAuthProvider(name)`: returns the provider for a name, or `undefined` if the name is unknown or the provider is not configured.

## Relationships
- Uses `createProviderRegistry` from `src/infrastructure/runtime/provider-registry.ts` for storage and lookup.
- Imports `googleOAuthProvider` from `./google` and `githubOAuthProvider` from `./github`. Both implement the `OAuthProvider` type from `./port`.
- Calls `isOAuthProviderConfigured` from `../config` to decide whether a provider is enabled.
- `scenarios/support/doubles/account/development.ts` is the place where the `fake` test double is registered. The doc comment gives the older path `scenarios/support/development-doubles.ts`.
- The OAuth controllers (`get-oauth-start`, `get-oauth-callback`, `post-oauth-link-start`) are neighbors in the graph. The doc comment says the controller returns 404 for a provider that `resolveOAuthProvider` doesn't return.
- `src/modules/account/services/public-config.ts` is a neighbor. The `enabledProviders` doc comment says it feeds `GET /config`.
- The contract and integration tests listed as neighbors exercise this registry indirectly.

## Notes
- `fake` is deliberately not seeded here. It is a test double that lives outside `src/`, and the development doubles register it.
- An unset `NODE_OAUTH_GOOGLE_*` pair makes `google` behave as if the route did not exist. The failure is loud (a 404 from the controller), not silently wrong. The comment compares this to `NODE_ANTIBOT_PROVIDER` for antibot.
- To add a provider in a live deployment, add a file and call `registerOAuthProvider`.
