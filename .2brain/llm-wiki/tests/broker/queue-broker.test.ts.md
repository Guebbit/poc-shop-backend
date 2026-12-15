---
source: tests/broker/queue-broker.test.ts
source_sha256: 8b9f98f3d1aa6116cd33a70b3530e324861de8cfd67eb3b03391ebbe88515a4e
context_sha256: e7fdeaae28025339810c1492037b58385e873e80b67b91f7ed6944d2a5b6290a
generated_at: 2026-12-14T15:16:35.208188+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/broker/queue-broker.test.ts

## Purpose
Integration tests that run the queue adapter (`src/infrastructure/adapters/queue.ts`) against a real RabbitMQ. The sibling unit suite mocks `amqplib`, so it only proves which arguments are passed. This file covers behavior only a broker can answer: whether the topology declares on the running version, whether a retry republish carries the `x-retry-attempt` header that `attemptsOf` reads, and where a message goes once a delivery limit is spent. It deliberately leaves out the webhook path through the broker and publish-confirm refusal/timeout.

## Key elements
- **Constants**: `RETRY_DELAY_SECONDS = 1`, `MAX_ATTEMPTS = 2` (short knobs to keep cases fast) and `DELIVERY_LIMIT = 3` (mirrors `QUORUM_DELIVERY_LIMIT` in `queue.ts`). `anyPayload` is `z.unknown()`, since the cases test delivery rather than the contract.
- **Lifecycle**: `beforeAll` starts the broker with `startRabbitMq()`, and `afterAll` stops it. `afterEach` stops every adapter and closes every raw connection the case opened, and it resets the `inspector` channel. Close errors are swallowed.
- **`uniqueQueue()`**: random queue name per case, so leftovers never leak between cases.
- **`waitUntil(check, what, timeoutMs=15000)`**: polls through `retryUntil` every 100 ms and rejects with a message naming `what`.
- **`quiet(ms)`**: a plain delay, used to assert that something does NOT happen.
- **`inBrokerEnvironment(body, extra)`**: wraps a case in `withEnvironmentOverrides`, setting `NODE_RABBITMQ_URL`, `NODE_QUEUE_RETRY_DELAY_SECONDS` and `NODE_QUEUE_MAX_ATTEMPTS`.
- **`bootAdapter(environment)`**: calls `jest.resetModules()`, imports a fresh copy of the adapter, runs `startQueue()`, and waits until `queueState() === 'ready'`. Each copy is tracked for teardown.
- **`rawChannel()`**: a plain amqplib channel on the run's vhost, standing in for anything that is not the adapter.
- **`depth(name)` / `consumers(name)`**: live counts via a passive `checkQueue`, not the management API, whose counters lag. Both share a lazily opened `inspector` channel.
- **`recorder(decide)`**: a handler that records each delivery (`Seen`: payload, raw message, timestamp). `decide(call)` resolves true to ack, false to park, or throws to retry.
- **`crashOnce(queue)` / `crashRepeatedly(queue, times)`**: consume one delivery on a raw channel and close the channel without acking, which simulates a crashed worker. `crashRepeatedly` returns each delivery's `x-delivery-count` header.
- **Test groups**:
  - `the topology on a real broker`: checks that work, `.retry` and `.dead` queues are quorum queues with the expected arguments (delivery limit, at-least-once dead-lettering, `reject-publish`, dead-letter exchange and routing keys, retry TTL). It also checks that a second adapter copy's re-declare is accepted.
  - `retry and parking`: a throwing handler gets its job back after the TTL with `x-retry-attempt` set, and a job is parked in `<queue>.dead` once its attempts are spent. Later cases are not visible here.

## Relationships
- Tests `src/infrastructure/adapters/queue.ts` (`startQueue`, `stopQueue`, `queueState`, `publishToQueue`, `consumeFromQueue`), importing it fresh for each case.
- Uses `startRabbitMq` and the `TestRabbitMq` type from `tests/broker/support/rabbitmq.ts` to start and stop the throwaway broker, and to read its URL and management queue details.
- Uses `withEnvironmentOverrides` from `@tests/environment` (`tests/support/environment.ts`) and `retryUntil` from `@tests/eventually` (`tests/support/eventually.ts`).

## Notes
- Needs a running broker with the management plugin. The first run may pull a container image, hence `jest.setTimeout(120_000)`.
- The adapter keeps its channel in module state. Two `bootAdapter()` calls therefore behave like two processes, which the idempotent-declare case relies on.
- A re-declare with differing arguments would give `PRECONDITION_FAILED` and close the channel, so a successful delivery on the second copy proves the declare was accepted.
- Retry timing assertions allow slack: the redelivery gap must be at least `RETRY_DELAY_SECONDS * 900` ms.
