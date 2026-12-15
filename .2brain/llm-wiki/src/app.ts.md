---
source: src/app.ts
source_sha256: 2f1da52d2de03a13630be85e834974480a47da0f3f1cb514dfcf2525a8a93ef1
context_sha256: ee718421d1c3656c0e6f48dc9a79a94dcbe93efb6747f7d7501d04731f292715
generated_at: 2026-12-14T10:42:00.399698+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app.ts

## Purpose

Exports `createApp()`, which builds one Express application: it registers the enabled modules, mounts the full middleware stack and routes, and returns the app together with its `boot`/`start`/`stop` lifecycle. Importing the file does nothing by itself. Building the app, not importing it, is what registers modules and mounts middleware. Nothing here decides to serve traffic; a separate entry point calls `start()`.

## Key elements

- **`createApp(options?)`**: synchronous builder.
  - Applies `options.env` through `installEnvironment` if given.
  - Creates the Express app and calls `registerModules(enabledModules, APP_CONFIG_SLICES)`.
  - Logs "translation provider: none" when `isTranslationAvailable()` is false.
  - Mounts the middleware stack, then the routes, then error handling.
  - Returns `{ app, boot, start, stop }`.
  - Can be called more than once. Each call is an independent instance with its own `activeServer`.
- **`AppInstance`**: the return type.
  - `app`: the mounted Express app, usable directly (for example by supertest) without booting.
  - `boot()`: brings up the database, cache, queue and workers, then i18n and validation messages. It does not bind a socket.
  - `start()`: runs `boot`, then the extension's `afterBoot`, then listens on `NODE_PORT`/`NODE_HOST` from `serverConfig()`. It is idempotent while the server is listening.
  - `stop()`: graceful shutdown built by `createStop`. The in-flight promise is memoised, so concurrent callers share one shutdown.
- **`AppOptions`**:
  - `env`: environment overrides laid over the process environment. `undefined` unsets a variable.
  - `extension`: an optional `AppExtension`.
- **`AppExtension`**:
  - `install(app)`: mounts extra routes.
  - `afterBoot()`: a step that runs between boot and listening.
  - Only the demo profile uses it (`scenarios/run-server.ts`). Production passes none.
- **Module-level `boot`**: `bootProcess(WEB_SERVER_SELECTION_TIMEOUT_MS)`, the shared boot with the web process's short wait for a reachable Mongo server.

## Relationships

- **Side-effect imports:** `./infrastructure/config/dotenv` is imported first so `.env` is loaded before config is read. `startTracing()` from `@infrastructure/runtime/otel-sdk` is called at module load.
- **`@infrastructure/config/store`:** supplies `installEnvironment` and `EnvironmentOverrides`.
- **`@app/process-boot`:** supplies `bootProcess` and `createStop`.
- **`@app/config`:** supplies `APP_CONFIG_SLICES`, passed to `registerModules`.
- **Middleware installers:** each install helper owns the ordering within its own group.
  - `@app/security`: `installSecurity`, `installRequestParsing`, `applyServerTimeouts`.
  - `@app/request-context`: `requestIdMiddleware`, `installRequestContext`.
  - `@app/telemetry`: `installTelemetry`.
  - `@app/static-assets`: `installStatic`.
  - `@app/routes`: `installRoutes`.
  - `@app/error-handling`: `installErrorHandling`.
- **Infrastructure middlewares:** `attachLocale` comes from `@infrastructure/http/middlewares/locale`. `closeWhileDraining` comes from `@infrastructure/http/middlewares/connection-close`.
- **`@infrastructure/adapters/logger`:** `logger` writes the server start and listening messages.
- **Runtime helpers:** `listenOn` binds the socket. `markServerListening` makes `GET /readyz` start answering 200. `serverConfig` supplies the port and host.
- **`scenarios/apply.ts`:** calls `boot()` but never `start()`, so it does not bind `NODE_PORT`. It also calls `installEnvironment` itself before the first import of this file.
- **`package.json`:** listed as a graph neighbor. No direct interaction is visible in this file.

## Notes

- **OTel ordering:** OTel must initialize before express, http and the models are imported. The main entry point starts it itself and imports this file dynamically. With a static import, such as in a test or script, ES imports are hoisted above the `startTracing()` call. There the call is only a safety net, not the ordering guarantee.
- **Middleware order is behavior.** The registration order is:
  1. `closeWhileDraining`
  2. `requestIdMiddleware`
  3. security
  4. static files
  5. `attachLocale`
  6. request parsing
  7. request context
  8. telemetry
  9. extension routes
  10. `installRoutes`
  11. error handling

  The reasons for the order:
  - The draining mark is first so every refusal tells the client to reconnect.
  - The request id precedes security so a refused request can still be correlated.
  - Security precedes the rate limiter because `trust proxy` decides what `request.ip` means.
  - Static files come before the limiter so images do not spend the request budget.
  - The locale precedes parsing so the limiter's 429 and a parser's 400/413/415 speak the caller's language.
  - Extension routes must be mounted before `installRoutes`, because its 404 catch-all would swallow anything mounted after it.
  - Error handling comes last because an Express error handler only catches what was mounted before it.
- **Environment overrides are process-wide.** The config slices are process-wide, so the last app built wins. Read-at-import settings, such as a limiter's budget, see overrides only if they were installed before the first import of this file.
- **Server timeouts:** `applyServerTimeouts` runs right after `listen`, before the first request can arrive.
- **Readiness:** `markServerListening()` is called only after the socket is open and the server is stored in `activeServer`.
- **Demo extension binding:** the demo profile's tokens use a public, hard-coded secret, so `run-server.ts` sets the host to loopback. By default the host is unset, which binds every interface.
- **Mutation testing:** two logger calls are marked `// Stryker disable next-line all`.
