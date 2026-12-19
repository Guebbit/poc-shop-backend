---
source: src/app/process-boot.ts
source_sha256: 1fb05994340f073eff72f1aca5abba684daa07f0ba0c2f8c5463167a8807accf
context_sha256: f575b4cd1bf5c9d7f65bd71c85cb02fbcb8b3530c00e5735b781afeefebd4f2e
generated_at: 2026-12-19T10:52:54.697585+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/process-boot.ts

## Purpose
The startup and shutdown sequence shared by the web process and the worker process, so the two can't drift apart: a step added for one is a step the other gets. It connects the stores and queue, sets up rendering and validation messages, and provides the graceful stop. It does not bind queue consumers (the worker's own last step) or open a listener (each process does that itself).

## Key elements
- **`bootProcess(serverSelectionTimeoutMs?)`** returns a `Promise<void>` and runs these steps in order:
  1. `startDatabase`, with the optional server-selection timeout. Undefined keeps the driver default.
  2. `startCache`.
  3. `startQueue`. This is the publishing side only.
  4. `registerImageWriteback()`.
  5. `setJobStaleThresholds([...appJobs, ...resolveJobs(enabledModules)])`.
  6. `bootRendering()`.
  7. `startLocaleOverrideRefresh()`, but only if `isLocaleOverrideAvailable()`.
  8. `registerValidationMessages()`.
  
  It rejects if a store can't connect.
- **`createStop(currentServer, modules, afterStop)`** returns a `() => Promise<void>` stop function for the process's signal handlers.
  - It calls `shutdownInfra` with the listener, which drains first. The stores then close in reverse startup order.
  - It passes two settle callbacks. The first waits for in-flight outbox nudges (`settleOutboxNudges` via `settleWithin`). The second runs every enabled module's optional `settle(timeoutMs)` hook in parallel.
  - A second call joins the in-flight shutdown instead of closing twice. When the teardown settles, it calls `afterStop()` and clears the stored promise.

## Relationships
- **`src/app.ts`, `src/app/worker-process.ts`**: these are the two processes that share this boot and stop. The module doc says each opens its own listener and the worker binds consumers last. The exact call sites aren't visible in this file.
- **`./boot-rendering`**: `bootRendering()` handles files, templates and the admin's edits (i18n, mail templates, admin copy). It is the same step every scheduled job runs.
- **`./jobs`**: `appJobs` feeds the stale-threshold registration.
- **`./workers`**: `registerImageWriteback` runs during boot.
- **`@infrastructure/adapters/cache` and `adapters/queue`**: `startCache` and `startQueue`.
- **`@infrastructure/runtime/database`**: `start`, used as `startDatabase`.
- **`@infrastructure/runtime/server-lifecycle`**: `shutdownInfra` performs the actual ordered teardown.
- **`@infrastructure/runtime/settle`**: `settleWithin` bounds the outbox settle.
- **`@infrastructure/observability/metrics-registry`**: `setJobStaleThresholds`.
- **`@infrastructure/i18n` (index and overrides)**: the locale-override availability check and refresh timer.
- **`@infrastructure/http/validation-messages`**: `registerValidationMessages`.
- **`@kernel/registry`, `../modules`**: `resolveJobs`, `AppModule` and `enabledModules` supply the module jobs and settle hooks.
- **`@kernel/outbox`**: `settleOutboxNudges`.
- **`docs/understand/extension-points.md`**: a documentation neighbor in the dependency graph.

## Notes
- Order matters. `registerValidationMessages` must come after i18n because the map resolves its copy through `t`. Registering it earlier would install a translator with no dictionary behind it.
- The locale refresh timer is skipped when no provider is available (`locales` uninstalled), since it would have nothing to poll.
- Every process must export the job stale thresholds. Otherwise its jobs fall back to the 48 h default in the alerts.
- `registerImageWriteback` runs in both roles. The worker runs the digest job, and the web process runs it inline when the broker is unconfigured or down.
- On shutdown, relay passes that have already started are allowed to finish. A lost pass is only republished a minute later by the sweep, but one cut mid-write logs errors on every deploy.
- Each module's `settle` hook gets the whole timeout share, not a slice. The hooks run side by side, and each is already bounded by it.
