---
source: src/infrastructure/adapters/queue.ts
source_sha256: 12aa42a689398a48c2b35d691f0b2ae2fd1fc381bf23092179f7d8d916e3913f
context_sha256: 0b565c1fb0cd635754d6a545dd59db59a984c4f1c30de7915facce7ad5ece7b4
generated_at: 2026-12-19T10:57:29.714397+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/queue.ts

## Purpose
RabbitMQ (AMQP 0-9-1) adapter built on `amqplib`. It owns the process's single broker connection and confirm channel, and it degrades to no-ops when the broker isn't configured (`publishToQueue` returns `false`). Producers don't call it directly. They go through `job-dispatch.ts`, which uses the durable fallback queue when the broker is down and runs the job inline when no broker is configured.

## Key elements
- `isQueueEnabled()` – true when an AMQP URL can be built and `NODE_RABBITMQ_ENABLED` is set. It is exported so callers can branch before building a job payload (for example `enqueueEmail` sends inline).
- `getAmqpUrl()` (private) – uses `NODE_RABBITMQ_URL` if set. Otherwise it assembles `amqp://user:pass@host:port` from fragments, URL-encoding the user and password. If the port is missing, the queue is considered off.
- `setupChannel(model)` – amqplib's recovery `setup` hook, run after every (re)connect including the first.
  - It creates a confirm channel and sets it as `currentChannel`.
  - It replays all registered consumers onto the new channel with `replayConsumers`.
  - It handles channel `error` and `close` events. On a channel-only close it reopens after `CHANNEL_REOPEN_DELAY_MS` (1000 ms), using an `unref`'d timer.
  - On `PRECONDITION_FAILED` (406) it does not retry. It logs an error every time, and queue work runs inline until the queue is redeclared and the app restarted.
- `RECOVERY_OPTIONS` / `recoveryOptions()` – the options passed to amqplib's `recovery` option. Under test, `maxRetries` is 0.
- `boundQueueRetries()` – exported. Caps connection retries at `JOB_MAX_RETRIES` (3) for scheduled-job processes, which have no forced-exit deadline.
- Module state:
  - `currentChannel`
  - `recoveringConnection`
  - `connectionStarted`
  - `connectionGeneration`, bumped by `stopQueue` so a dial that lands after a stop is closed
  - `consumerTags`
  - `inFlightHandlers`, which lets `stopQueue` wait for running handlers
- `unavailabilityLog` – a warn-once latch from `managed-connection`. It is shared by mid-flight publish failures and the connection's `disconnect` event, and it logs at `error` level.
- `publishToQueue` and `stopQueue` – referenced in the visible docs. `publishToQueue` needs the broker's confirmation to tell a real failure from write-buffer backpressure, and `stopQueue` cancels consumers and closes the connection. `ensureConnecting` is the function that starts the connection. The rest of the file isn't shown here, so their details aren't covered.

## Relationships
- `job-dispatch.ts` is the producer entry point and handles the fallback and inline paths described above.
- `managed-connection.ts` supplies `unavailabilityLatch` and `DependencyStatus`. Its own lifecycle isn't used here. Redis keeps that demand-driven lifecycle, and only the warn-once latch is shared.
- `config.ts` supplies `queueConfig()`, which provides the `NODE_RABBITMQ_*` settings.
- `logger.ts` is used for error logging.
- `@domain-primitives/time` supplies `DAY_MS`.
- Other imports are `@infrastructure/runtime/config` (`isTestEnvironment`), `@infrastructure/runtime/settle` (`settleWithin`), `@infrastructure/observability/metrics-queue` (`queueJobsDeadLetteredTotal`), `WORKER_CHANNELS` from `@types`, `getJson` from `@guebbit/js-toolkit`, and the `zod` type `ZodType`.
- The graph also links `email.worker.ts`, `image.worker.ts`, `job-drain.ts`, `mailer.ts`, `workers.ts`, `process-boot.ts`, `run-job.ts`, `reapply-erasures.ts`, `upload.ts` and `scenarios/support/live-broker.ts` to this file. The visible portion doesn't show how each one uses it. `run-job.ts` is the likely caller of `boundQueueRetries`, since the docs say the job runner calls it.

## Notes
- Reconnection is delegated to amqplib's `recovery` option (2.0.1+), not a custom lifecycle. It retries forever with backoff, except under test or after `boundQueueRetries()`.
- `currentChannel` being `undefined` means "take the slow lane". Nothing waits for the channel to become available.
- A confirm channel is used deliberately so publish failures can be distinguished from local buffering.
- Timers are `unref`'d so tests and graceful shutdown don't hang.
- `quarantineUploadedImages` and `enqueueImageDigest` fall back to inline work when the queue is dead. The module docs say this changes request latency, which is why outages are logged at `error` level.
