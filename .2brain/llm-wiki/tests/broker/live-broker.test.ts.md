---
source: tests/broker/live-broker.test.ts
source_sha256: 3a930e7e4f68a4a5675d21ee7f4332f0bd65efa9c1293f2eeddcd8062229f5eb
context_sha256: 4ebe65a9022e5b80c6df9668eb485e1a068d07bbcc3cf55823302aca374b7424
generated_at: 2026-12-14T15:16:15.496758+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/broker/live-broker.test.ts

## Purpose
Integration test suite for the live entry's broker gate (`createBrokerGate` in `scenarios/support/live-broker.ts`), run against a real throwaway RabbitMQ instead of a mocked `amqplib`. It checks that a restore can't run while pre-restore jobs remain, and that the first snapshot isn't taken while workers still have build jobs to do. A real broker is needed to see whether `purgeQueue` empties a quorum queue and how `checkQueue` behaves on an undeclared queue.

## Key elements
- `broker` / `connection`: the `TestRabbitMq` started in `beforeAll` (via `startRabbitMq`) and an `amqplib` connection used to fill queues. Both are closed or stopped in `afterAll`.
- `beforeEach`: resets `mockOutbox.pending`, points `E2E_RABBITMQ_MANAGEMENT_URL` at the broker, and purges the broker so every case starts empty.
- `mockOutbox` and the `jest.mock('@kernel/outbox', …)` stand-in: `relayOutbox` is a no-op and `outboxEventModel.countDocuments` returns the case-controlled pending count.
- `onBroker(body)`: runs `body` with `NODE_RABBITMQ_URL` set to the test broker.
- `queueOne(queue)`: declares a durable queue and publishes one message.
- `depthOf(queue)`: returns the ready message count via `checkQueue`.
- `holdOne(queue)`: consumes one message and leaves it unacknowledged, like a worker mid-job. It returns an acknowledge function.
- Constants: `WORK_QUEUE` (`worker.email.send`), `GATE_TIMEOUT_MS` (600), `QUIET_TIMEOUT_MS` (30 s), `STATISTICS_LAG_MS` (20 s). The Jest timeout is 120 s.
- Test groups:
  - `quiesce`: resolves on an empty broker. Refuses, naming the queue, for a message on a work queue or a retry queue. Refuses on pending outbox rows.
  - `purge`: empties the work, retry and dead-letter queues, after which the broker is quiet. Ignores undeclared queues.
  - `a job a worker holds`: an unacked job blocks `quiesce` ("held by a worker"). `purge` rejects with "still holds" until the job is acked.
  - `a management API that cannot be asked`: building the gate without `E2E_RABBITMQ_MANAGEMENT_URL` throws. With an unreachable management URL, `quiesce` and `purge` reject with `BrokerUnavailableError`.
  - `a gate for a switched-off queue`: with `NODE_RABBITMQ_ENABLED=0`, both calls are no-ops and never connect.

## Relationships
- `scenarios/support/live-broker.ts`: the code under test (`createBrokerGate`, with `quiesce()` and `purge()`).
- `scenarios/support/demo.ts`: supplies `BrokerUnavailableError`, asserted in the unreachable-management-API cases.
- `src/infrastructure/adapters/queue.ts`: supplies `retryQueueOf` and `deadLetterQueueOf`, used to build the retry and dead-letter queue names.
- `tests/broker/support/rabbitmq.ts`: supplies `startRabbitMq` and `TestRabbitMq`, which provide the broker's `url`, `managementUrl` and `stop()`, plus a management client used to read a queue's unacknowledged count.
- `tests/support/environment.ts`: supplies `withEnvironmentOverrides` and `setProcessEnvironment` for env manipulation.
- `tests/support/eventually.ts`: supplies `eventually`, used to poll until the management API shows the unacked job.

## Notes
- The management API's counts lag deliveries by its 5 s statistics tick, and longer for quorum queues. The "restore waits" case therefore polls with `eventually` up to `STATISTICS_LAG_MS` rather than sleeping.
- An unacked message is not "ready", so `depthOf` returns 0 for it. Only the management API can see it.
- `QUIET_TIMEOUT_MS` allows for the two clean looks a quiet broker needs, a 20 s settle apart.
- The outbox is mocked because it is a database concern.
- Needs a broker; see `tests/broker/support/rabbitmq.ts`.
