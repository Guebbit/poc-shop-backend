---
source: scenarios/support/live-broker.ts
source_sha256: 110ac8265bf9b7110452deea189858492685ee033e52afeef5dc86404fcfc052
context_sha256: 0213e6d268ff5b7a37780dd0a0a190346ca4a733dae7a110c71eba0086712e43
generated_at: 2026-12-14T10:10:14.589851+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/live-broker.ts

## Purpose
Gives the live E2E entry a view of RabbitMQ. The demo is built once at boot and replayed by every `POST /__test/restore`. Mail and image jobs queued by the build are picked up by a worker shortly afterward, so this file lets the build wait until the broker is quiet before the snapshot is captured. It also lets a restore empty the broker before rows are written back, so a previous spec's jobs do not run against the restored demo.

## Key elements
- `createBrokerGate(timeoutMs = QUIESCE_TIMEOUT_MS)` is the only export. It returns a `BrokerGate` with `quiesce` and `purge`.
  - If the queue is switched off, both halves are no-ops.
  - If the queue is on and `E2E_RABBITMQ_MANAGEMENT_URL` is unset, it throws.
  - `quiesce` opens a connection and polls every 250 ms until the deadline. Each poll checks ready messages, unacknowledged messages and pending outbox rows.
  - The purge half is not visible in the portion of the file provided.
- `brokerUrl()` rebuilds the broker URL from `queueConfig()`, using either a ready URL or host, port and credentials. It returns `undefined` when the queue is disabled.
- `workQueues()` lists the work queues from `WORKER_CHANNELS`, plus their retry queues (`retryQueueOf`) and dead-letter queues (`deadLetterQueueOf`).
- `onChannel()` runs one operation on its own channel. A missing queue (AMQP 404) yields a fallback value instead of an error.
- `nonEmpty()` uses `checkQueue` to return the queues with ready messages.
- `withConnection()` opens an amqplib connection, runs a callback, then closes the connection.
- `managementTarget()` parses `E2E_RABBITMQ_MANAGEMENT_URL` into an origin, a Basic auth header and the vhost taken from the AMQP URL.
- `unacknowledged()` calls `GET /api/queues/{vhost}` on the management API and returns queues with at least one unacknowledged message. It throws `BrokerUnavailableError` if the API times out, does not answer or answers non-OK. The response is parsed with a zod schema.
- `pendingOutbox()` runs `relayOutbox()`, then counts `outboxEventModel` documents with status `pending`.
- Constants:
  - `QUIESCE_TIMEOUT_MS` is 120 s.
  - `POLL_MS` is 250 ms.
  - `SETTLE_MS` is 20 s.
  - `MANAGEMENT_TIMEOUT_MS` is 5 s.

## Relationships
- `./demo` supplies the `BrokerGate` type and `BrokerUnavailableError`. Its `installDemo` calls the gate around a build and a restore.
- `@infrastructure/adapters/config` provides `queueConfig` for the connection settings.
- `@infrastructure/adapters/queue` provides `retryQueueOf` and `deadLetterQueueOf` for queue naming.
- `@kernel/outbox` provides `relayOutbox` and `outboxEventModel`, used to flush and count pending outbox events.
- `@types` provides `WORKER_CHANNELS`, the list of work queue names.

## Notes
- A worker must be running beside the server (`npm run e2e:worker`). Without one, `quiesce` times out.
- The file works from the `scenarios/` side only. It deliberately avoids adding queue depth or purge APIs to `src/`.
- Ready counts come over AMQP, but unacknowledged counts come from the management API, whose statistics lag.
- Accepted limit: a job a worker took less than about 10 s before a restore can read as "held: 0". The restore may then proceed, and that job's mail or row can appear after it. The boot wait avoids this by looking twice, 20 s apart (`SETTLE_MS`). Closing the gap would need the worker to report its own in-flight count, which is a `src/` change.
- If the management API is unreachable, the wait or restore fails with a 503 instead of guessing that nothing is running.
- A new channel is opened for each queue check because the broker closes a channel that asks about a missing queue. A no-op `error` listener is attached so that closure does not stall the connection.
