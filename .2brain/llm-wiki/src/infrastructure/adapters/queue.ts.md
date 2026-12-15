---
source: src/infrastructure/adapters/queue.ts
source_sha256: 12aa42a689398a48c2b35d691f0b2ae2fd1fc381bf23092179f7d8d916e3913f
context_sha256: 60b8d914630581ffd5d30a1746d0fdb244a54b2263a790bd4bc0e37df492b93c
generated_at: 2026-12-14T10:51:53.484803+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/queue.ts

## Purpose
RabbitMQ (AMQP 0-9-1) adapter built on `amqplib`. It owns the single confirm channel the process publishes and consumes on, and it reconnects through amqplib's `recovery` option. When the broker is not configured, every function no-ops and `publishToQueue` returns `false`. Producers go through `job-dispatch.ts` instead of calling this file directly. That module either holds the job in the durable fallback queue (broker down) or tells the caller to run it inline (no broker configured).

## Key elements
- `isQueueEnabled()` returns true when an AMQP URL can be built and `NODE_RABBITMQ_ENABLED` is set. It is exported so callers can branch before building a payload (for example `enqueueEmail` sends inline).
- `getAmqpUrl()` (internal) uses `NODE_RABBITMQ_URL` if set. Otherwise it assembles `amqp://user:pass@host:port` with URL-encoded credentials, and it requires `NODE_RABBITMQ_PORT`. It returns `undefined` when the queue is off.
- `setupChannel(model)` is the recovery `setup` hook. It runs after every (re)connect and does the following:
  - Creates a confirm channel.
  - Attaches `error` and `close` handlers.
  - Sets `currentChannel`.
  - Calls `replayConsumers(ch)` to re-bind known consumers.
- `RECOVERY_OPTIONS` and `recoveryOptions()` pass `setup` to amqplib. They use `maxRetries: 0` under test, and `maxRetries: 3` after `boundQueueRetries()`.
- `boundQueueRetries()` makes the process give up on an unreachable broker after a few tries. The job runner calls it.
- Module state:
  - `currentChannel`
  - `recoveringConnection`
  - `connectionStarted`
  - `connectionGeneration` (bumped by `stopQueue` so a connection that lands after a stop is closed)
  - `consumerTags`
  - `inFlightHandlers`
- `unavailabilityLog` is a warn-once latch from `managed-connection`. It is shared by publish failures and the `disconnect` event, and it logs at `error` level.
- `CHANNEL_REOPEN_DELAY_MS` is 1000 ms. `PRECONDITION_FAILED` is the AMQP reply code 406.

The rest of the file (connection kickoff, `publishToQueue`, consumers, `stopQueue`) is referenced in the visible code but not shown, so it is not described here.

## Relationships
- `job-dispatch.ts` is the producer entry point. It uses this adapter and falls back to the durable queue or inline execution.
- `config.ts` supplies `queueConfig()`, which provides the URL, host, port, credentials and the enabled flag.
- `managed-connection.ts` supplies `unavailabilityLatch` and `DependencyStatus`. Its own connection lifecycle is deliberately not used for RabbitMQ.
- `logger.ts` is used for the error logs.
- `time.ts` supplies `DAY_MS`.
- `docs/understand/defences/denial-of-service.md` is a related neighbor.
- Other neighbors are `email.worker.ts`, `image.worker.ts`, `job-drain.ts`, `mailer.ts`, `workers.ts` and `process-boot.ts`. They are plausibly the consumers, workers, boot and drain code that sit on top of this adapter. Their specific interactions are not visible in the shown portion of the file.
- `scripts/ops/run-job.ts` is probably where `boundQueueRetries` is called ("the job runner"). `scripts/ops/reapply-erasures.ts` and `scenarios/support/live-broker.ts` are also neighbors. The shown portion does not confirm how they interact with this file.

## Notes
- It uses amqplib's `recovery` option (2.0.1+). Recovery retries the connection forever with backoff and re-runs `setup` on each connect, which is what re-declares queues and re-binds consumers.
- A channel can close while the connection stays up. In that case `setupChannel` re-opens a channel on the same connection after 1 s, using an `.unref()`'d timer.
- On `PRECONDITION_FAILED` (406), the channel is not re-opened. The error is logged every time, not through the once-only latch, and queue work runs inline until the queue is redeclared and the app restarts.
- The channel is a confirm channel so `publishToQueue` can tell a real publish failure from write-buffer backpressure.
- `maxRetries: 0` under test stops amqplib's non-`unref`'d retry timer from keeping the test process alive. Scheduled jobs are capped at 3 retries, with backoff of 100, 200 and 400 ms.
- A dead queue is logged at `error`, not `warn`. Callers such as `quarantineUploadedImages` and `enqueueImageDigest` then fall back to running work inline, which changes request latency.
