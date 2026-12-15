---
source: src/infrastructure/runtime/server-lifecycle.ts
source_sha256: a3ce4358ffe2e908c0523f15adf672c9a23ae00511c20c7f7ef828403b78c327
context_sha256: 42db11bfd27fb1ad7dfc681131b38b6e5add9efdf0759d0cd460645321592a49
generated_at: 2026-12-14T11:15:58.992748+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/server-lifecycle.ts

## Purpose
Orchestrates graceful shutdown and boot-failure handling. It sequences the stop calls that each infrastructure adapter already exposes, and enforces a deadline so a stuck teardown cannot hang the process. It does not know how any individual adapter stops, and it is decoupled from Express middleware and route mounting.

## Key elements
- `listenOn(app, port, host?)` binds an Express app and resolves with the `Server` only once it is actually listening. It rejects on bind errors such as EADDRINUSE or EACCES, which Express 5 passes to the same callback as success.
- `failBoot(error, stopFunction)` logs the error, runs the teardown (ignoring its failures), then calls `process.exit(1)`. Exiting lets a restart policy act on a process that connected to Mongo but never listened.
- `SHUTDOWN_SHARES` splits `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS` into per-step shares: `drain` 0.3, `modules` 0.25, `inFlight` 0.1, `idempotency` 0.05 and `queue` 0.2. They sum to less than 1 on purpose, which leaves time for the cache, database and telemetry to close.
- `closeServer(server)` is a promisified `server.close()`. It ends SSE streams first and closes idle keep-alive connections immediately. A timer calls `closeAllConnections()` once the `drain` share has elapsed. The timer is `unref`'d.
- `shutdownInfra(server?, settleInFlight?, settleModules?)` runs the teardown chain in this order:
  1. Close the server if it is listening.
  2. Stop the locale override refresh.
  3. Run `settleModules`.
  4. Settle idempotency marks.
  5. Run `settleInFlight`.
  6. Stop the job drain and the queue.
  7. Stop the cache, pub/sub, limits Redis and the database.
  8. Shut down analytics, then tracing.
- `createShutdownHandler(stopFunction)` returns a signal listener. The first signal starts shutdown, and later signals are logged and ignored. On the first signal it:
  - calls `markServerDraining()`;
  - reads `NODE_SHUTDOWN_DELAY_MS`;
  - arms an `unref`'d forced-exit timer that calls `process.exit(1)` after delay plus timeout;
  - calls `stopConsuming()` without awaiting it, and starts stopping the held-job loops.

## Relationships
- Imports stop and settle functions from these adapters and modules:
  - `adapters/cache` (`stopCache`);
  - `adapters/pubsub` (`stopPubSub`);
  - `adapters/limits-redis` (`stopLimitsRedis`);
  - `adapters/job-drain` (`stopJobDrain`);
  - `adapters/queue` (`stopConsuming`, `stopQueue`);
  - `i18n` (`stopLocaleOverrideRefresh`);
  - `http/middlewares/idempotency` (`settleIdempotencyMarks`);
  - `http/sse` (`endSseStreams`);
  - `observability/analytics` (`shutdownAnalytics`).
- It uses `adapters/logger` for logging.
- It also imports from `runtime/otel-sdk` (`shutdownTracing`), `runtime/database` (`stopDatabase`), `runtime/config` (`serverConfig`, `isTestEnvironment`) and `runtime/readiness` (`markServerDraining`).
- The neighbors `src/app.ts`, `src/app/process-boot.ts` and `src/app/worker-process.ts` are the likely callers of `listenOn`, `failBoot`, `createShutdownHandler` and `shutdownInfra`. The visible content only mentions `createApp()`'s `stop` as the intended teardown for `failBoot`.

## Notes
- Keep `NODE_SHUTDOWN_DELAY_MS` plus `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS` below the orchestrator's own grace period. Otherwise the platform SIGKILLs the container before the forced-exit timer fires.
- The delay exists so a load balancer sees `/readyz` return 503 before the listener closes.
- Each step in `shutdownInfra` swallows its own failures, so a broken Redis cannot block the database from closing.
- The queue is stopped before the cache so a running job cannot reopen the closed cache connection.
- Analytics and tracing are shut down last so they capture the teardown above them.
- `shutdownInfra` works without a server, for example in CLIs that boot without listening.
- The `docs/operate/health-checks.md` document, section "shutting-down-behind-a-load-balancer", is referenced for the delay and timeout rationale.
