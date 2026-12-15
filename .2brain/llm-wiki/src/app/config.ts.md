---
source: src/app/config.ts
source_sha256: 267b8725c956642e1b695c225d5e9d08a1057f172e069bf0f63a1a6d11d8a599
context_sha256: 0c7dc4aebda5a1292570e9bcc8c6e1e8d99fa03f971e5ba48268c8315c34b10a
generated_at: 2026-12-14T10:42:33.838289+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/config.ts

## Purpose
Defines the app tier's own configuration and assembles the single list of every config slice a boot validates (infrastructure, kernel, app, and per-module). It lets any entry point judge the whole environment in one pass, including provider-selector probes, so typos are refused at boot rather than on the first request.

## Key elements
- `appConfig` — `defineConfig` slice named `app`. Variables:
  - `NODE_JSON_BODY_LIMIT` (default `100kb`)
  - `NODE_HTTP_HEADERS_TIMEOUT_MS` (default 15000)
  - `NODE_HTTP_REQUEST_TIMEOUT_MS` (default 2 minutes)
  - `NODE_HTTP_KEEP_ALIVE_TIMEOUT_MS` (default 5000)
  - `NODE_TRUST_PROXY_HOPS` (default 0)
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
