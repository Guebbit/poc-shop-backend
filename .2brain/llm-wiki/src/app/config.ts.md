---
source: src/app/config.ts
source_sha256: 267b8725c956642e1b695c225d5e9d08a1057f172e069bf0f63a1a6d11d8a599
context_sha256: 0c7dc4aebda5a1292570e9bcc8c6e1e8d99fa03f971e5ba48268c8315c34b10a
generated_at: 2026-12-19T10:52:19.477027+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/config.ts

## Purpose
Defines the app tier's own configuration (HTTP server bounds, trust-proxy hops, security contact fields) and assembles the single list of every config slice a boot validates. Infrastructure, kernel, app and per-module slices are judged together, so a bad environment is refused at boot, whichever entry point starts the process.

## Key elements
- `appConfig` — `defineConfig` slice named `app`. Variables:
  - `NODE_JSON_BODY_LIMIT` (default `100kb`).
  - `NODE_HTTP_HEADERS_TIMEOUT_MS` (default 15000).
  - `NODE_HTTP_REQUEST_TIMEOUT_MS` (default 2 minutes).
  - `NODE_HTTP_KEEP_ALIVE_TIMEOUT_MS` (default 5000).
  - `NODE_TRUST_PROXY_HOPS` (default 0).
  - `NODE_SECURITY_CONTACT`, `NODE_SECURITY_EXPIRES` and `NODE_SECURITY_POLICY_URL` (plain text).
- `infrastructureRateLimits` (module-private) — a `rateLimitBudgetConfig` slice named `infrastructure-rate-limits`, built from `INFRASTRUCTURE_RATE_LIMITS`. It covers the budgets no single module owns.
- `securityTxtSettings()` — returns the parsed `appConfig()` values plus `NODE_URL` from `siteConfig()`, as `SecurityTxtSettings`.
- `APP_CONFIG_SLICES` — every infrastructure, kernel and app slice, each mapped to its `.slice`. It includes the provider "probe" entries (`mailTransportProbe`, `humanChallengeProviderProbe`, `analyticsProviderProbe`). These probes check selector names whose valid values live in registries that import their own config, so a typo fails at boot rather than on the first request.
- `allConfigSlices(appModules)` — `APP_CONFIG_SLICES` plus the slices each module manifest contributes (via `moduleConfigSlices`).
- `assertProcessConfig()` — runs `assertConfig` over `allConfigSlices(enabledModules)`. It throws `ConfigError` on any problem. It is meant for entry points that don't go through `createApp()`.

## Relationships
- `src/infrastructure/config/define.ts` and `fields.ts` supply `defineConfig`, `assertConfig`, `ConfigSlice` and the `int`/`text` field builders.
- `src/infrastructure/adapters/config.ts`, `src/infrastructure/http/config.ts`, `src/infrastructure/adapters/antibot-providers/index.ts` and `src/infrastructure/adapters/mail-transports.ts` supply the infrastructure slices and probes listed in `APP_CONFIG_SLICES`.
- `src/infrastructure/http/middlewares/rate-limit.ts` provides `INFRASTRUCTURE_RATE_LIMITS`.
- `src/domain-primitives/time.ts` provides `MINUTE_MS`.
- `src/app/security-txt.ts` defines the `SecurityTxtSettings` type that `securityTxtSettings()` returns. `src/app/security.ts` and `src/app/system-routes.ts` sit alongside it in the app tier.
- `scripts/run-script.ts` uses `assertProcessConfig` (the file's doc comment names `runScript`). `scripts/setup/required-keys.ts` is a graph neighbor, but this file doesn't show how it uses it.
- `src/app.ts` and `src/app/worker-process.ts` are app-tier neighbors. The doc comment says `registerModules` consumes `APP_CONFIG_SLICES`, but the file doesn't show where `registerModules` lives.

## Notes
- Adding a new config slice to the boot validation means adding its accessor to `APP_CONFIG_SLICES`. Module-owned slices come from each manifest's `AppModule.config` instead.
- Slice order in `allConfigSlices` is stable: app-tier slices first, then module slices.
- `assertProcessConfig` uses `enabledModules` from `../modules`.
