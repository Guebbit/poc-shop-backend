---
source: src/infrastructure/runtime/server-lifecycle.ts
source_sha256: a3ce4358ffe2e908c0523f15adf672c9a23ae00511c20c7f7ef828403b78c327
context_sha256: 607d6848fe8a5c45a56ee0b163eb7ad63cc7e41d321d20f3f2a5f172a0057181
generated_at: 2026-12-19T11:06:14.997352+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/server-lifecycle.ts

## Purpose
Orchestrates graceful shutdown and boot-failure handling. It sequences the stop calls that each infrastructure adapter already exposes (server, queue, cache, pubsub, Redis limits, database, analytics, tracing). A deadline stops a stuck teardown from hanging the process. It doesn't implement how any adapter stops, and it is independent of Express middleware and route mounting.

## Key elements
- `listenOn(app, port, host?)`: binds an Express app and resolves with the `Server` once it is listening. It rejects on bind errors such as EADDRINUSE or EACCES, because Express 5 passes those errors to the same callback as success.
- `failBoot(error, stopFunction)`: logs the error, runs the teardown and ignores its failure, then calls `process.exit(1)`. Exiting lets a restart policy act on a process that connected to Mongo but never listened.
- `SHUTDOWN_SHARES`: fractions of `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS` given to each step: `drain` 0.3, `modules` 0.25, `inFlight` 0.1, `idempotency` 0.05, `queue` 0.2. They sum to less than 1 on purpose, which leaves time for the cache, database and telemetry to close.
- `closeServer(server)`: promisifies `server.close()`.
  - It ends SSE streams first and closes idle keep-alive connections immediately.
  - After the `drain` share, an unref'd timer calls `closeAllConnections()` to cut any remaining responses.
- `shutdownInfra(server?, settleInFlight?, settleModules?)`: runs the teardown chain in this order:
  1. Close the server, if one is given and still listening.
  2. `stopLocaleOverrideRefresh`.
  3. The `settleModules` callback, with the `modules` budget.
  4. `settleIdempotencyMarks`.
  5. The `settleInFlight` callback.
  6. `stopJobDrain` and `stopQueue`.
  7. `stopCache`, `stopPubSub`, `stopLimitsRedis` and `stopDatabase`.
  8. `shutdownAnalytics`, then `shutdownTracing`.

  The file's comments say each step swallows its own failures, so one broken dependency does not block the next.
- `createShutdownHandler(stopFunction)`: returns a signal listener.
  - Only the first signal runs the shutdown. Later signals are logged and ignored.
  - The first signal calls `markServerDraining()`, so `/readyz` answers 503 and responses carry `Connection: close`.
  - It reads `NODE_SHUTDOWN_DELAY_MS` (the lame-duck delay) and arms an unref'd forced-exit timer for `delay + NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`. When that timer fires, it logs an error and calls `process.exit(1)`.
  - It calls `stopConsuming()` without awaiting it, and its failure is ignored. `stopQueue` cancels the consumer again later.
  - It also stops the held-job loops claiming new jobs. Per the code comment, this call never rejects and has a budget of 0. The visible text cuts off before the call itself, so the page doesn't name the function.

## Relationships
- Directly imports and calls these adapters and runtime modules:
  - `adapters/logger` for logging.
  - `adapters/cache` (`stopCache`).
  - `adapters/pubsub` (`stopPubSub`).
  - `adapters/limits-redis` (`stopLimitsRedis`).
  - `adapters/job-drain` (`stopJobDrain`).
  - `adapters/queue` (`stopConsuming`, `stopQueue`).
  - `http/middlewares/idempotency` (`settleIdempotencyMarks`).
  - `http/sse` (`endSseStreams`).
  - `runtime/config`, which supplies the timeout and delay settings.
  - `runtime/readiness` (`markServerDraining`).
  - `runtime/database`, `runtime/otel-sdk`, `observability/analytics` and `i18n`.
- The other listed neighbors (`src/app.ts`, `src/app/process-boot.ts`, `src/app/worker-process.ts`, the `k8s/base/*.yaml` manifests and `package.json`) are not referenced in the visible content. Likely callers wire `listenOn`, `failBoot`, `createShutdownHandler` and `shutdownInfra`, but the visible text does not show them.
- The comments refer to the orchestrator's grace period, which is platform configuration.

## Notes
- Keep `NODE_SHUTDOWN_DELAY_MS` plus `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS` below the orchestrator's grace period. If it isn't, the platform SIGKILLs the container before the forced-exit timer fires.
- The forced-exit timer is armed before the delay, so it covers the delay and the teardown together.
- The delay lets a load balancer see the 503 and stop routing here before the listener closes.
- Order matters. The queue stops before the cache, because a running job would otherwise reopen the closed cache connection. Idempotency marks settle before the database closes. Analytics and tracing close last so they capture the teardown.
- `shutdownInfra` takes the `settleInFlight` and `settleModules` callbacks because infrastructure must not import the layers above it.
- A comment notes that a CLI that boots without listening can call `shutdownInfra` without a server.
- The `// Stryker disable` comments exclude the log lines from mutation testing.
