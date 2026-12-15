---
source: src/app/worker-process.ts
source_sha256: 70f8f0a97e7955ce7560384dd02d2f76d1331ce6e2a581d5a2c85973bdbad33f
context_sha256: 86b1f76be11812faab4388309af8692b51637b34bd76eb921fb42a7e0a1e7820
generated_at: 2026-12-14T10:44:35.174808+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/worker-process.ts

## Purpose
Defines the worker process: it takes jobs off the broker (one copy per `worker` service) and runs the handlers for emails, image processing, webhook delivery and the like. The web process only publishes jobs. The worker also exposes a small HTTP listener for the container health check and the Prometheus scrape.

## Key elements
- `WorkerInstance` — interface returned by `createWorker`:
  - `boot()` connects and binds every consumer without opening the listener.
  - `start()` runs `boot`, then opens the listener and resolves with the `Server`.
  - `stop()` shuts down gracefully: stops consuming, lets running jobs settle, closes the stores.
- `createWorker()` — synchronous factory. It calls `registerModules(enabledModules, APP_CONFIG_SLICES)` immediately. Connecting and consuming wait for `boot`/`start`. It tracks the opened `Server` in `activeServer`.
- `createWorkerApp()` (private) — builds the Express app:
  - `helmet()`.
  - A `Cache-Control: no-store` header on every response.
  - `GET /livez`, which returns `ok` as plain text.
  - Each module's `workerMounts` (`basePath`, `routes`), such as the Prometheus scrape.
  - A fallback that returns a 404 through `rejectResponse`.
- `bootWorker()` (private) — runs `bootProcess()`, then `registerWorkers()`.

## Relationships
- `./process-boot` — `bootProcess` does the shared boot (stores, queue, translations, mail templates, the admin's copy), the same one the web process uses. `createStop` builds `stop` from the active server, the enabled modules and a reset callback.
- `./workers` — `registerWorkers` binds the queue consumers. It runs last, after `bootProcess`.
- `./config` — `APP_CONFIG_SLICES` is passed to `registerModules`.
- `../modules` — `enabledModules` supplies the modules to register and their `workerMounts`.
- `@kernel/registry` — `registerModules` registers the modules (event subscriptions and the config gate).
- `@infrastructure/runtime/config` — `serverConfig().NODE_WORKER_PORT` gives the listener port.
- `@infrastructure/runtime/server-lifecycle` — `listenOn` binds the Express app to that port.
- `@infrastructure/http/response` — `rejectResponse` produces the 404 response.
- `@infrastructure/adapters/logger` — logs the "Worker listening" line.
- `tests/unit/app/worker-process.test.ts` — unit tests for this module. `tests/unit/scripts/ops/reencrypt.test.ts` is also a graph neighbor, but the file's content shows no direct interaction with it.

## Notes
- Order matters. Modules register in `createWorker`, `bootProcess` runs next, and consumers bind last. A job taken before i18n is up would render a translation key instead of a sentence.
- It does not serve the API's routes, run the scheduler (`cron` does) or hold the rate-limit store.
- The listener binds on every interface, not loopback, so the scraper can reach it over the network. Its only routes are the liveness probe and the token-guarded scrape.
- `/livez` reports that the process answers. It never checks dependencies.
- The worker app has no session, rate limit or locale handling.
