---
source: tests/contract/config.contract.test.ts
source_sha256: f763eae550b1a46671342fee2b3f400b30926305c62db9c88f66767844cbf99a
context_sha256: 4f9d8915d8dc18ba955b49930a8168c1ec9a5d8d339c863073ae80cec2235d67
generated_at: 2026-12-14T15:17:36.035380+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/config.contract.test.ts

## Purpose
Contract tests for the public `GET /config` endpoint, the single response a client boots from. It checks that the session config, OAuth providers, antibot (human-challenge) config, support address and Terms version all arrive together, publicly, and with the right caching headers. Each piece is owned elsewhere; this file only pins that they are combined in one response.

## Key elements
- `setupTestDb()` — called once at module level to prepare the test database.
- `describe('GET /config')` — the whole suite. Cases cover:
  - **Default response:** status 200 with no credential. `antibot` is `{ provider: 'none', parameters: {}, rungs: { identityBudgets: true, emailPolicy: 'off' } }`. `session.mode` is defined, and `session.lifetimeSeconds` has numeric `short`, `medium` and `long`. `oauthProviders` is an array.
  - **`supportEmail`:** reflects `NODE_SUPPORT_EMAIL`.
  - **`termsVersion`:** reflects `NODE_TERMS_VERSION`.
  - **OAuth providers:** a provider registered with `registerOAuthProvider('fake', ...)` appears in `oauthProviders`.
  - **Turnstile:** `NODE_ANTIBOT_PROVIDER=turnstile` with `NODE_ANTIBOT_TURNSTILE_SITE_KEY` publishes the provider and `parameters.siteKey`.
  - **Email policy:** `NODE_ANTIBOT_EMAIL_POLICY=mx` shows up as `rungs.emailPolicy`.
  - **Caching:** a successful response has `Cache-Control: public, max-age=60`.
  - **Invalid config:** an unknown antibot provider name returns 500 with `Cache-Control: no-store`. An unknown email policy also returns 500. Neither falls back to a default.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`) — imported for its side effects to set up the contract-test environment.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) — provides `setupTestDb`.
- `@tests/http` (`tests/support/http.ts`) — provides `api()`, the HTTP client used for `GET /config`. The `tests/support/api.ts` neighbor is not imported directly here.
- `@tests/environment` (`tests/support/environment.ts`) — provides `setEnvironment`, which sets the `NODE_*` variables per test.
- `@modules/account/oauth/providers` (`src/modules/account/oauth/providers/index.ts`) — provides `registerOAuthProvider`, used to add a provider to the registry.
- `@scenarios/support/doubles/account/oauth-fake` (`scenarios/support/doubles/account/oauth-fake.ts`) — provides `fakeOAuthProvider`, the fake registered under the name `'fake'`.

## Notes
- The tests rely on `setEnvironment` for setup. The first test explicitly sets `NODE_ANTIBOT_PROVIDER` and `NODE_ANTIBOT_EMAIL_POLICY` to `undefined` to assert the default state. The file does not show how overrides are reset between tests.
- Misconfiguration is deliberately a hard failure (500 plus `no-store`), so a bad value is never cached or silently defaulted.
