---
source: src/app/process-boot.ts
source_sha256: 1fb05994340f073eff72f1aca5abba684daa07f0ba0c2f8c5463167a8807accf
context_sha256: c51dc7a0f8d8902fa25a0af523ab0df2934a68d01264d5d7e7f72eb237a16091
generated_at: 2026-12-14T10:43:27.204227+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/process-boot.ts

## Purpose
Holds the startup and shutdown sequences shared by the web process and the worker process, so the two cannot drift apart: a step added for one is a step the other has. It connects the stores and queue, sets up rendering and validation messages, and builds the graceful stop. It does not bind queue consumers (the worker's own last step) or open a listener (each process does that itself).

## Key elements
- **`bootProcess(serverSelectionTimeoutMs?)`** returns `Promise<void>`. It runs these steps in order:
  1. Start the database. The optional timeout is passed to the driver as the server-selection timeout.
  2. Start the cache.
  3. Start the queue (publishing only).
  4. Call `registerImageWriteback()`.
  5. Call `setJobStaleThresholds([...appJobs, ...resolveJobs(enabledModules)])`.
  6. Run `bootRendering()`.
  7. Start the locale-override refresh, but only if `isLocaleOverrideAvailable()`.
  8. Call `registerValidationMessages()`.

  It rejects if a store cannot connect.
- **`createStop(currentServer, modules, afterStop)`** returns a `() => Promise<void>` stop function for the process's signal handlers.
  - It calls `shutdownInfra` with the current server (read at stop time).
  - It passes two settle callbacks. The first waits for outbox nudges via `settleWithin(new Set([settleOutboxNudges()]), timeoutMs)`. The second runs every module's optional `settle(timeoutMs)` hook in parallel.
  - A `.finally` calls `afterStop()` and clears the in-flight promise.

## Relationships
- **`src/app/boot-rendering.ts`**: `bootRendering()` supplies the rendering step (files, templates, admin edits).
- **`src/app/jobs.ts`**: `appJobs` is combined with module jobs to compute stale thresholds.
- **`src/app/workers.ts`**: `registerImageWriteback` is called during boot.
- **`src/app/worker-process.ts` and `src/app.ts`**: Not imported here. They are the two processes this module serves, and their own startup and stop code is outside this file.
- **`src/infrastructure/adapters/cache.ts` and `queue.ts`**: `startCache` and `startQueue`.
- **`src/infrastructure/runtime/database.ts`**: `start` is imported as `startDatabase`.
- **`src/infrastructure/runtime/server-lifecycle.ts`**: `shutdownInfra` performs the actual drain and store closing.
- **`src/infrastructure/runtime/settle.ts`**: `settleWithin` bounds the outbox settle.
- **`src/kernel/outbox.ts`**: `settleOutboxNudges` provides the outbox settle.
- **`src/infrastructure/i18n/index.ts`**: `isLocaleOverrideAvailable` and `startLocaleOverrideRefresh`.
- **`src/infrastructure/i18n/overrides.ts`**: Not imported by this file. The overrides sit behind the i18n index.
- **`src/infrastructure/http/validation-messages.ts`**: `registerValidationMessages`.
- **`src/infrastructure/observability/metrics-registry.ts`**: `setJobStaleThresholds`.
- **`@kernel/registry` and `../modules`**: `resolveJobs`, the `AppModule` type, and `enabledModules`.

## Notes
- Step order matters:
  - Validation messages are registered after i18n because the map resolves its copy through `t`. Registering earlier would install a translator with no dictionary behind it.
  - The queue starts before consumers exist. Consuming is left to the worker.
- Job stale thresholds are set in both processes. Otherwise alerts would fall back to the 48 h default for that process's jobs.
- `registerImageWriteback()` runs with or without a broker. The worker runs the digest job, and the web process runs it inline when the broker is unconfigured or down.
- The locale refresh timer is skipped when no provider exists (the `locales` package is uninstalled), because there would be nothing to poll.
- `createStop` is idempotent. A second call while a stop is in flight returns the same promise. Once the stop settles, the state resets.
- Outbox relay passes that have already started finish first on shutdown. A lost one is published about a minute later by the sweep, but one cut mid-write logs errors at every deploy.
- Module `settle` hooks each receive the full timeout share and run side by side.
- See `docs/understand/scaling.md#graceful-shutdown`.
