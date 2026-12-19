---
source: src/app/config.ts
<<<<<<< HEAD
source_sha256: 267b8725c956642e1b695c225d5e9d08a1057f172e069bf0f63a1a6d11d8a599
context_sha256: 0c7dc4aebda5a1292570e9bcc8c6e1e8d99fa03f971e5ba48268c8315c34b10a
generated_at: 2026-12-14T10:42:33.838289+00:00
=======
generated_at: 2026-12-19T06:11:11.271286+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/app/config.ts

## Purpose
<<<<<<< HEAD
Defines the app tier's own configuration and assembles the single list of every config slice a boot validates (infrastructure, kernel, app, and per-module). It lets any entry point judge the whole environment in one pass, including provider-selector probes, so typos are refused at boot rather than on the first request.

## Key elements
- `appConfig` — `defineConfig` slice named `app`. Variables:
=======
Defines the app tier's own configuration (HTTP server bounds, trust-proxy hops, security.txt contact fields) and assembles the single list of every config slice a process validates at boot. Infrastructure, kernel, and app slices are judged together so a deployment's whole environment is checked in one pass, whether the process starts via `createApp()` or a script.

## Key elements
- `appConfig`: `defineConfig` slice named `app`. Its variables are:
>>>>>>> core
  - `NODE_JSON_BODY_LIMIT` (default `100kb`)
  - `NODE_HTTP_HEADERS_TIMEOUT_MS` (default 15000)
  - `NODE_HTTP_REQUEST_TIMEOUT_MS` (default 2 minutes)
  - `NODE_HTTP_KEEP_ALIVE_TIMEOUT_MS` (default 5000)
  - `NODE_TRUST_PROXY_HOPS` (default 0)
<<<<<<< HEAD
  - `NODE_SECURITY_CONTACT`, `NODE_SECURITY_EXPIRES`, `NODE_SECURITY_POLICY_URL` (text, no default)
- `infrastructureRateLimits` (module-private) — a rate-limit budget slice named `infrastructure-rate-limits`, built from `INFRASTRUCTURE_RATE_LIMITS`.
- `securityTxtSettings()` — returns the `appConfig()` values plus `NODE_URL` from `siteConfig()`, typed as `SecurityTxtSettings`.
- `APP_CONFIG_SLICES` — every infrastructure, kernel and app slice, each mapped through `.slice`. It includes the probes `mailTransportProbe`, `humanChallengeProviderProbe` and `analyticsProviderProbe`.
- `allConfigSlices(appModules)` — `APP_CONFIG_SLICES` followed by `moduleConfigSlices(appModules)`.
- `assertProcessConfig()` — calls `assertConfig` over `allConfigSlices(enabledModules)`. It throws `ConfigError` on a bad environment.

## Relationships
- `src/infrastructure/config/define.ts` and `src/infrastructure/config/fields.ts` supply `defineConfig`, `assertConfig`, `ConfigSlice`, `int` and `text`.
- `src/infrastructure/adapters/config.ts` and `src/infrastructure/http/config.ts` provide slices that are aggregated here (along with other infrastructure and kernel config modules).
- The provider probes come from `src/infrastructure/adapters/antibot-providers/index.ts` and `src/infrastructure/adapters/mail-transports.ts`, which own the provider registries.
- `src/infrastructure/http/middlewares/rate-limit.ts` provides `INFRASTRUCTURE_RATE_LIMITS`.
- `src/domain-primitives/time.ts` provides `MINUTE_MS`.
- `src/app/security-txt.ts` defines `SecurityTxtSettings`, the type that `securityTxtSettings()` returns.
- Per its doc comments, `registerModules` and `runScript` read `APP_CONFIG_SLICES`. `registerModules` also adds each manifest's own slices. `scripts/run-script.ts` uses `assertProcessConfig` for ops scripts that bypass `createApp()`.
- `../modules` supplies `enabledModules`, and `@kernel/module-config` and `@kernel/registry` supply the module slices and the `AppModule` type.

## Notes
- Adding a new infrastructure or kernel config means adding its accessor to `APP_CONFIG_SLICES`. Module-owned config belongs in the module manifest (`AppModule.config`) instead.
- Probe entries are listed alongside normal slices so that invalid provider names fail at boot.
=======
  - `NODE_SECURITY_CONTACT`, `NODE_SECURITY_EXPIRES` and `NODE_SECURITY_POLICY_URL` (plain text)
- `infrastructureRateLimits` (module-private): a rate-limit budget slice built from `INFRASTRUCTURE_RATE_LIMITS`, for budgets no single module owns.
- `securityTxtSettings()`: returns `appConfig()` merged with `NODE_URL` from `siteConfig()`, for the security.txt builders.
- `APP_CONFIG_SLICES`: the list of non-module slices, each mapped to `.slice`. It covers:
  - runtime: node environment, logging, server, database, tracing
  - security: pseudonym, PII
  - adapters: mail, queue, redis, image, outbound, antibot
  - HTTP: site, rate limit, upload, response cache, idempotency, SSE
  - other infrastructure: locale, persistence, analytics
  - kernel: reauth, outbox
  - app
  - three provider probes: mail transport, human challenge provider, analytics provider
- `allConfigSlices(appModules)`: `APP_CONFIG_SLICES` followed by `moduleConfigSlices(appModules)`.
- `assertProcessConfig()`: calls `assertConfig` over `allConfigSlices(enabledModules)`. It throws `ConfigError` on a bad environment.

## Relationships
- **Defines with:** `src/infrastructure/config/define.ts` supplies `defineConfig`, `assertConfig` and `ConfigSlice`. `src/infrastructure/config/fields.ts` supplies the `int` and `text` field builders.
- **Slices pulled in from:** `src/infrastructure/adapters/config.ts`, `src/infrastructure/http/config.ts` and `src/infrastructure/http/middlewares/rate-limit.ts` (`INFRASTRUCTURE_RATE_LIMITS`).
- **Probes from:** `src/infrastructure/adapters/antibot-providers/index.ts` and `src/infrastructure/adapters/mail-transports.ts`.
- **Time constant:** `src/domain-primitives/time.ts` supplies `MINUTE_MS`.
- **Consumers:** `src/app/security-txt.ts` imports the `SecurityTxtSettings` type that `securityTxtSettings()` returns. The doc comments say `registerModules` and `runScript` (`scripts/run-script.ts`) read `APP_CONFIG_SLICES`, and that `runScript` calls `assertProcessConfig`. The other neighbors (`src/app.ts`, `src/app/security.ts`, `src/app/system-routes.ts`, `src/app/worker-process.ts`, `scripts/setup/required-keys.ts`) are related through the dependency graph. This file's content doesn't show how they use it.
- **Module slices:** module-owned slices arrive via `moduleConfigSlices` in `@kernel/module-config`. The enabled modules come from `../modules`.

## Notes
- Provider probes (`mailTransportProbe`, `humanChallengeProviderProbe`, `analyticsProviderProbe`) reject a mistyped provider name at boot. Their valid names live in registries that import their own config, so the typo would otherwise surface only on the first request.
- A new infrastructure or kernel config slice must be added to `APP_CONFIG_SLICES`, or boot validation won't check it. Module slices come from each module's manifest (`AppModule.config`) instead.
- `assertProcessConfig` is for entry points that skip `createApp()`. The comments say `registerModules` does the equivalent validation at app boot.
- See `docs/operate/configuration.md#who-owns-what`.
>>>>>>> core
