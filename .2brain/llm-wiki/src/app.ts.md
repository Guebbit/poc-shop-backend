---
source: src/app.ts
source_sha256: 2f1da52d2de03a13630be85e834974480a47da0f3f1cb514dfcf2525a8a93ef1
context_sha256: c138d1c87289a57f359d8e08008474658f493aad20612ec294a665bfb95aaac7
generated_at: 2026-12-19T10:52:03.907681+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app.ts

## Purpose
Exports `createApp()`, which builds one Express application. It registers the enabled modules, mounts the full middleware stack and routes, and returns a start/stop lifecycle. Importing the file does nothing. Calling `createApp()` is what registers modules and mounts middleware. The file also makes sure `.env` is loaded and OpenTelemetry starts before the code it instruments is imported.

## Key elements
- `createApp(options?)` builds the app synchronously. It optionally installs environment overrides, registers modules, mounts middleware and routes in a fixed order, and returns an `AppInstance`.
- `AppInstance` has four members:
  - `app`: the mounted Express app. A supertest agent can use it without booting.
  - `boot()`: calls the shared `bootProcess` with `WEB_SERVER_SELECTION_TIMEOUT_MS`. It sets up the database, cache, queue and workers, then i18n.
  - `start()`: runs `boot()`, then the extension's `afterBoot`, then listens on `NODE_PORT`/`NODE_HOST`. It is idempotent while the server is listening.
  - `stop()`: graceful shutdown built by `createStop`. The shutdown promise is memoised, so concurrent callers share one shutdown.
- `AppOptions` has two fields:
  - `env`: `EnvironmentOverrides` passed to `installEnvironment`.
  - `extension`: an optional `AppExtension`.
- `AppExtension` has two hooks:
  - `install(app)`: mounts extra routes before the routes' 404 catch-all.
  - `afterBoot()`: runs between boot and listening.
- Module-level side effects: `import './infrastructure/config/dotenv'`, then `startTracing()`.

## Relationships
- **`src/infrastructure/config/dotenv.ts`**: imported first so `.env` is loaded before the config store reads the environment.
- **`src/infrastructure/config/store.ts`**: provides `installEnvironment` and `EnvironmentOverrides`, used when `createApp` is given environment overrides.
- **`src/infrastructure/adapters/logger.ts`**: the `logger` used for the "SERVER START", "Server listening" and "translation provider: none" messages.
- **`src/app/config.ts`**: supplies `APP_CONFIG_SLICES`, passed to `registerModules`.
- **`src/app/process-boot.ts`**: supplies `bootProcess` and `createStop`.
- **`src/app/security.ts`**: supplies `installSecurity`, `installRequestParsing` and `applyServerTimeouts`. The last is applied to the server right after it starts listening.
- **`src/app/request-context.ts`**: supplies `requestIdMiddleware` and `installRequestContext`.
- **`src/app/telemetry.ts`**: supplies `installTelemetry`.
- **`src/app/static-assets.ts`**: supplies `installStatic`.
- **`src/app/routes.ts`**: supplies `installRoutes`, which includes the 404 catch-all.
- **`src/app/error-handling.ts`**: supplies `installErrorHandling`, which is mounted last.
- **`src/infrastructure/http/middlewares/connection-close.ts`**: supplies `closeWhileDraining`, the first middleware.
- **`scenarios/apply.ts`**: calls `boot()` but never `start()`, so it never binds `NODE_PORT`. It installs the environment itself before importing this file.
- Other imports are `@kernel/registry`, `./modules` (`enabledModules`), `@kernel/translation`, `@infrastructure/runtime/*` (otel-sdk, config, server-lifecycle, database, readiness) and `@infrastructure/http/middlewares/locale`.
- `docs/understand/layers-quick-map.md` and `package.json` are neighbors in the graph. This file does not use them directly.

## Notes
- **Middleware order is the behaviour.** The order is:
  1. `closeWhileDraining`
  2. `requestIdMiddleware`
  3. `installSecurity`
  4. `installStatic`
  5. `attachLocale`
  6. `installRequestParsing`
  7. `installRequestContext`
  8. `installTelemetry`
  9. `extension.install`
  10. `installRoutes`
  11. `installErrorHandling`

  Each install documents its own internal ordering.
- **Tracing order.** With a static import, such as in a test or script, the imports are hoisted above `startTracing()`. In that case the call is only a safety net, not the ordering guarantee. The file's comments say the application entry point starts OTel itself and imports this file dynamically.
- **Environment overrides are process-wide.** The last app built wins. Settings read at import time, such as a limiter's budget, only see overrides installed before the first import of this file.
- **Readiness.** `markServerListening()` runs only after `listen` succeeds, and `GET /readyz` answers 200 only from then on.
- **Multiple instances.** `createApp()` can be called more than once. Each instance has its own `activeServer` closure.
- **Demo host binding.** `NODE_HOST` is unset by default, which binds every interface. The demo profile sets it to loopback because its tokens use a public, hard-coded secret.
- **No `locales` module.** This is a supported deployment shape. The file logs "translation provider: none — content is monolingual".
