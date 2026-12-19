---
source: tests/unit/infrastructure/adapters/queue.test.ts
source_sha256: 421df7212de841db811384de92346ed26b985952a6b38d750907a67fc6555f8e
context_sha256: 7d7a8a1ebd14e5ea156f0365c36e63e59f04fe8b99ea00a79a720c0e0cd4fbaa
generated_at: 2026-12-19T12:44:37.412433+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/queue.test.ts

## Purpose
Jest unit tests for the RabbitMQ queue adapter (`@infrastructure/adapters/queue`). `amqplib` is fully mocked, so the tests cover the adapter's publish, consume, connection and recovery logic, quorum and dead-letter queue declaration, and parked-message counting without a real broker.

## Key elements
- **`amqplib` mock**: `mockConnect` replays amqplib's recovery contract. It captures the `recovery.setup` callback, awaits it before resolving, and resolves only once. A reconnect is simulated by `simulateReconnect()`, which re-runs `setup` and emits `connect`. `emitModelEvent` fires the handlers `queue.ts` registered through `model.on`.
- **Channel mocks**: `mockAck`, `mockNack`, `mockSendToQueue`, `mockAssertQueue`, `mockAssertExchange`, `mockBindQueue`, `mockPrefetch`, `mockConsume`, `mockCancel` and `mockChannelClose`. All are assembled by `channelMock()` and returned from `mockCreateConfirmChannel`.
- **`mockSendToQueue`**: by default it calls the confirm callback synchronously with no error. Individual tests override it to simulate backpressure, a broker refusal, or a confirm that never arrives.
- **Plain channel for `parkedCounts()`**: `mockCreateChannel`, `mockPlainAssertQueue` and `mockPlainChannelClose` back a separate plain channel. A broker error on a dead-letter depth check can therefore not be confused with one on the shared publish channel.
- **Constants**: `QUORUM_QUEUE_TYPE`, `DEAD_LETTER_ARGUMENTS` (quorum plus a 7-day `x-message-ttl`) and `AT_LEAST_ONCE_DEAD_LETTERING` (`at-least-once` strategy, `reject-publish` overflow). They are mirrored here because `queue.ts` does not export them, so any change to them must fail the `assertQueue` expectations.
- **Helpers**: `enableRabbitMQ()` and `disableRabbitMQ()` set or clear the `NODE_RABBITMQ_*` env vars through `setEnvironment`. `ensureConnected()` enables the queue, restarts it, and awaits the pending connect.
- **`beforeEach`**: resets `mockConnect`, `mockCreateChannel` and `mockPlainAssertQueue` to their defaults, so an unused `mockImplementationOnce` cannot leak into the next case.
- **Visible suites**: `isQueueEnabled()` and `publishToQueue()`. The `isQueueEnabled()` suite covers enablement from URL, HOST+PORT, or `NODE_RABBITMQ_ENABLED=0`. It also checks that credentials assembled from parts are URL-encoded, for example `p@ss/w#rd` becomes `p%40ss%2Fw%23rd`.
- **Imported but not exercised in the visible portion**: `consumeFromQueue`, `stopConsuming`, `boundQueueRetries`, `redactedBrokerTarget`, `parkedCounts`, `DEAD_LETTER_EXCHANGE`, `deadLetterQueueOf`, `RETRY_ATTEMPT_HEADER`, `EmailJobPayloadSchema`, `WORKER_CHANNELS`, `logger`, `queueJobsDeadLetteredTotal` and the `z`/`ZodType` types.

## Relationships
- Tests `src/infrastructure/adapters/queue.ts`, importing its public API: `isQueueEnabled`, `publishToQueue`, `consumeFromQueue`, `startQueue`, `stopQueue`, `stopConsuming`, `boundQueueRetries`, `redactedBrokerTarget`, `parkedCounts`, `DEAD_LETTER_EXCHANGE`, `deadLetterQueueOf` and `RETRY_ATTEMPT_HEADER`.
- Imports `logger` from `src/infrastructure/adapters/logger.ts` and `queueJobsDeadLetteredTotal` from `src/infrastructure/observability/metrics-queue.ts`, so it can check log and metric output for dead-lettered jobs.
- Imports `EmailJobPayloadSchema` and `WORKER_CHANNELS` from `@types` (`src/types/index.ts`) for payload validation and channel names.
- Uses `setEnvironment` from `tests/support/environment.ts` to toggle the broker env vars.
- The other neighbors (`src/modules/webhooks/services/attempt.ts`, `deliveries.ts`, `publish.ts` and `sweep.ts`, `src/modules/account/services/reauth.ts`, `src/modules/account/services/two-factor-outcomes.ts`, `src/modules/shop-tasks/services/digest.ts`, and `scenarios/support/doubles/payments/levers.ts`) are not imported in the visible portion. They are presumably queue consumers or users.

## Notes
- `getChannel()` never waits for a connection, so most cases go through `ensureConnected()` first.
- `publishToQueue` waits for the confirm callback, not `sendToQueue`'s return value.
- `disableRabbitMQ` runs in `afterEach` so env state does not leak between cases.
