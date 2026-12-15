---
source: src/infrastructure/adapters/job-drain.ts
source_sha256: fda155e167ae366cd9dad1d217488d7b218cd214fad5ec15f61bb0905ab8c9ef
context_sha256: 6d05054cc8ad16e95483434a4a8abfce1441a35114f34da7722ff60a041fd543
generated_at: 2026-12-14T10:49:19.165102+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/job-drain.ts

## Purpose
The worker-side half of the durable fallback queue. It runs loops that claim held jobs from the `jobs` store and run them through the same handler and schema the broker's consumer uses, so a held job and a broker-delivered one end the same way. It also runs consumers' `fallbackSweep`s while the broker is down.

## Key elements
- **`DrainConsumer`** (interface): what the drain needs of a consumer.
  - `queue`: the channel.
  - `kind`: a `JobKind`, which decides the worker role that runs it.
  - `handler(message)`: resolves `true` when done, `false` to park a permanent refusal. A throw means a transient failure.
  - `schema`: the Zod contract the held payload must still satisfy.
  - `fallbackSweep?`: an optional hook for consumers whose work has its own durable row, such as webhook deliveries.
- **`startJobDrain(consumers, role)`**: filters consumers with `isServedBy(role, …)` and starts the loops. It is idempotent, and does nothing if nothing is served. It starts one loop for the urgent mail channel (`WORKER_CHANNELS.EMAIL_URGENT`) and one shared loop for every other served channel. Only the shared loop gets the `fallbackSweep`s.
- **`stopJobDrain(timeoutMs)`**: sets `stopped`, clears pending timers, and waits for in-flight turns via `settleWithin(turnsInFlight, timeoutMs)`.
- **`loop` / `takeOne` / `runJob`** (internal):
  - `loop`: each turn runs the sweep if due, then claims one job. It reschedules immediately if a job was found, or after `IDLE_POLL_MS` (5s) if not.
  - `takeOne`: claims the next job. A job with no consumer is parked.
  - `runJob`: validates the payload with the schema (parks it on failure), runs the handler, then completes, parks or retries the job.
- **`renewWhile`**: renews the job lease every `CLAIM_LEASE_MS / 3` while the handler runs, so long jobs aren't claimed twice. A worker that dies stops renewing, and the lease lapses.
- **`park`**: increments `queue_jobs_dead_lettered_total` (labelled by queue), logs a warning, and calls `parkJob`.

## Relationships
- `src/infrastructure/persistence/job-store.ts`: supplies `claimNextJob`, `completeJob`, `parkJob`, `retryJobLater`, `renewJobLease`, `CLAIM_LEASE_MS` and the `JobDocument` type.
- `src/infrastructure/adapters/config.ts`: `queueConfig()` provides `NODE_QUEUE_MAX_ATTEMPTS` and `NODE_QUEUE_RETRY_DELAY_SECONDS`.
- `src/infrastructure/adapters/job-kinds.ts`: `JobKind` and `isServedBy` pick the consumers a role serves.
- `src/infrastructure/adapters/queue.ts`: `queueState()` is checked for `'unavailable'` to decide whether to run fallback sweeps.
- `src/infrastructure/observability/metrics-queue.ts`: the `queueJobsDeadLetteredTotal` counter.
- `src/infrastructure/runtime/config.ts`: the `WorkerRole` type.
- `src/infrastructure/runtime/settle.ts`: `settleWithin` is used when stopping.
- `src/infrastructure/adapters/logger.ts`: logging.
- `src/types/index.ts`: `WORKER_CHANNELS`, used to identify the urgent channel.
- `src/app/workers.ts` and `src/infrastructure/runtime/server-lifecycle.ts`: these are graph neighbors. By the file's design, `startJobDrain` and `stopJobDrain` are the entry points for worker startup and shutdown.
- `tests/integration/job-drain.test.ts`: integration tests for this module.

## Notes
- State is module-level (`stopped`, `timers`, `turnsInFlight`), so there is one drain per process. `stopped` starts as `true`.
- Each loop handles one job at a time, with no prefetch. The file describes this as the rare path.
- Retry and max-attempt settings come from `NODE_QUEUE_*`, the same numbers the broker consumers use. A job is parked when `attempts + 1 >= NODE_QUEUE_MAX_ATTEMPTS`.
- Fallback sweeps run at most every `FALLBACK_SWEEP_EVERY_MS` (15s), and only while `queueState() === 'unavailable'`. A failed sweep is logged and does not stop the loop.
- Timers are `unref()`'d, so they never keep the process alive on their own.
- The urgent loop is separate so a backlog of ordinary jobs never delays urgent mail such as reset links.
