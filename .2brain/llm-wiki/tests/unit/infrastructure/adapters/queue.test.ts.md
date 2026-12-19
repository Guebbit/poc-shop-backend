---
source: tests/unit/infrastructure/adapters/queue.test.ts
<<<<<<< HEAD
source_sha256: c41526c69a1b5f5476147550555d2364d5c9b768e737a1fc096c13c44fe497e4
context_sha256: 7d7a8a1ebd14e5ea156f0365c36e63e59f04fe8b99ea00a79a720c0e0cd4fbaa
generated_at: 2026-12-14T16:17:36.027852+00:00
=======
source_sha256: 421df7212de841db811384de92346ed26b985952a6b38d750907a67fc6555f8e
context_sha256: dd12580bda9e3c6bb020a3d720dfcd89abdc609d5161498c511cafba102f812e
generated_at: 2026-12-19T06:35:21.143360+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/queue.test.ts

## Purpose
<<<<<<< HEAD
Jest unit tests for the RabbitMQ queue adapter (`src/infrastructure/adapters/queue.ts`). The file mocks `amqplib` completely, so the adapter's enable/disable logic, URL building, confirm-based publishing, queue declaration and connection lifecycle can be checked without a real broker.

## Key elements
- **amqplib mock**: `mockConnect` replays amqplib's recovery contract.
  - `setup` is awaited before `connect` resolves.
  - `connect` resolves only once, on the first connect.
  - Reconnects surface as `connect`/`disconnect` events on the returned model.
- **Channel mocks**: `channelMock()` builds a confirm channel whose methods are all `jest.fn`s (`ack`, `nack`, `assertQueue`, `assertExchange`, `bindQueue`, `sendToQueue`, `prefetch`, `consume`, `cancel`, `close`, `on`).
  - By default `mockSendToQueue` invokes its confirm callback synchronously with no error.
  - Tests override it to simulate backpressure, a broker refusal, or a confirm that never arrives.
- **Plain channel mock**: `mockCreateChannel` returns a separate plain channel (`mockPlainAssertQueue`, `mockPlainChannelClose`) used for `parkedCounts()`. It is kept apart from the shared publish channel so errors on one cannot be mistaken for errors on the other.
- **`simulateReconnect()` / `emitModelEvent()`**: re-run the captured `setup` on a fresh model, then emit `connect`. `setup` is awaited before the event fires, matching the order in amqplib's own recovery code.
- **Mirrored constants**: `QUORUM_QUEUE_TYPE`, `DEAD_LETTER_ARGUMENTS` (quorum type plus a 7-day `x-message-ttl`) and `AT_LEAST_ONCE_DEAD_LETTERING` (`x-dead-letter-strategy: at-least-once`, `x-overflow: reject-publish`). They are copied rather than imported, so a change to the adapter's queue arguments fails the `assertQueue` expectations.
- **Helpers**:
  - `enableRabbitMQ` and `disableRabbitMQ` set and clear the `NODE_RABBITMQ_*` env vars through `setEnvironment`.
  - `ensureConnected` enables the queue, calls `stopQueue()` then `startQueue()`, and awaits the connect promise.
- **Test groups visible**:
  - `isQueueEnabled()` covers the URL, HOST+PORT and `NODE_RABBITMQ_ENABLED=0` cases. It also checks that credentials assembled from parts are URL-encoded, for example `p@ss/w#rd` becomes `p%40ss%2Fw%23rd`.
  - `publishToQueue()` covers returning `false` when disabled, publishing with `{ persistent: true }` plus a callback, and still resolving `true` on backpressure once the broker confirms.

## Relationships
- Tests the exports of `src/infrastructure/adapters/queue.ts`: `isQueueEnabled`, `publishToQueue`, `consumeFromQueue`, `startQueue`, `stopQueue`, `stopConsuming`, `boundQueueRetries`, `redactedBrokerTarget`, `parkedCounts`, `DEAD_LETTER_EXCHANGE`, `deadLetterQueueOf` and `RETRY_ATTEMPT_HEADER`.
- Imports `logger` from `src/infrastructure/adapters/logger.ts` and `queueJobsDeadLetteredTotal` from `src/infrastructure/observability/metrics-queue.ts`. These are used for the logging and dead-letter metric assertions.
- Imports `EmailJobPayloadSchema` and `WORKER_CHANNELS` from `@types` (`src/types/index.ts`). It also imports `zod` for payload schemas.
- Uses `setEnvironment` from `tests/support/environment.ts` to toggle the broker env vars.
- The other graph neighbors (webhook services, account reauth and two-factor services, shop-tasks digest, `scenarios/support/doubles/payments/levers.ts`) are not referenced in the visible part of the file.

## Notes
- `getChannel()` deliberately never waits for a connection. Tests that need a channel must go through `ensureConnected()`.
- `publishToQueue` relies on the broker's confirm callback, not on `sendToQueue`'s boolean return value. That boolean is only amqplib's local write-buffer signal, so treating it as failure would double-run a caller's inline fallback.
- Each `describe` block resets the environment in `afterEach(disableRabbitMQ)`.
=======
Jest unit tests for the RabbitMQ queue adapter (`@infrastructure/adapters/queue`). It replaces `amqplib` with in-file mocks so the adapter's behavior can be checked without a real broker. The mocks cover enabling and disabling the queue, connecting, publishing, consuming, dead-lettering, parked-message counts, and reconnect handling.

## Key elements
- **Mocked `amqplib`**: `jest.mock('amqplib')` routes `connect` to `mockConnect`. `connectLikeAmqplib` follows amqplib's recovery contract:
  - It awaits the captured `recovery.setup` callback before it resolves.
  - It resolves once, on the first connect.
  - It returns `recoveringModelMock`, which exposes `createConfirmChannel`, `createChannel`, `on` and `close`.
- **Channel mocks**: `channelMock()` builds a channel from `mockAck`, `mockNack`, `mockSendToQueue`, `mockAssertQueue`, `mockAssertExchange`, `mockBindQueue`, `mockPrefetch`, `mockConsume`, `mockCancel`, `mockChannelClose` and `mockChannelOn`.
  - `mockSendToQueue` invokes the confirm callback with no error by default, which simulates a successful broker confirm. Tests override it to simulate backpressure, a refusal, or a confirm that never arrives.
- **Plain channel for `parkedCounts()`**: `mockCreateChannel`, `mockPlainAssertQueue` and `mockPlainChannelClose` form a separate plain channel. A broker error while checking one queue's dead-letter depth therefore cannot be mistaken for an error on the shared publish channel.
- **Reconnect helpers**: `modelListeners`, `emitModelEvent` and `simulateReconnect`. `simulateReconnect` re-runs the captured `setup` on a fresh model and then emits `connect`.
- **Env helpers**: `enableRabbitMQ`, `disableRabbitMQ` and `ensureConnected`. `ensureConnected` enables the queue, runs `stopQueue()` then `startQueue()`, and awaits the connect promise.
- **Mirrored constants**: `QUORUM_QUEUE_TYPE`, `DEAD_LETTER_ARGUMENTS` (quorum plus a 7-day `x-message-ttl`) and `AT_LEAST_ONCE_DEAD_LETTERING`. These are not exported by `queue.ts`, so they are copied here so a change to the real arguments breaks the `assertQueue` expectations.
- **`beforeEach`**: resets `mockConnect`, `mockCreateChannel` and `mockPlainAssertQueue` to their defaults, so an unused `mockImplementationOnce` from one case does not leak into the next.
- **Visible `describe` blocks**:
  - `isQueueEnabled()` covers the env var combinations (URL, HOST+PORT, `NODE_RABBITMQ_ENABLED=0`) and URL-encoding of credentials assembled from parts.
  - `publishToQueue()` covers the disabled case (returns `false`) and a successful publish.
- **Other imports**: the file also imports `consumeFromQueue`, `stopConsuming`, `boundQueueRetries`, `redactedBrokerTarget`, `parkedCounts`, `DEAD_LETTER_EXCHANGE`, `deadLetterQueueOf`, `RETRY_ATTEMPT_HEADER`, `queueJobsDeadLetteredTotal`, `logger`, `EmailJobPayloadSchema`, `WORKER_CHANNELS`, `once` and zod. These are used by later tests that fall outside the visible portion.

## Relationships
- **`src/infrastructure/adapters/queue.ts`**: the module under test. Every adapter function it exports is imported and exercised here.
- **`src/infrastructure/adapters/logger.ts`**: `logger` is imported so tests can check what the adapter logs.
- **`src/infrastructure/observability/metrics-queue.ts`**: `queueJobsDeadLetteredTotal` is imported, presumably to check the dead-letter metric.
- **`src/types/index.ts`**: provides `EmailJobPayloadSchema` and `WORKER_CHANNELS` through the `@types` alias.
- **`tests/support/environment.ts`**: provides `setEnvironment`, imported as `@tests/environment`. It toggles the `NODE_RABBITMQ_*` variables.
- **Account and webhook services** (`reauth`, `two-factor-outcomes`, `attempt`, `deliveries`, `publish`, `sweep`): these are graph neighbors, and the visible portion has no direct interaction with them. They are likely consumers of the queue adapter.

## Notes
- `getChannel()` in `queue.ts` deliberately never waits for a connection. Tests that need a ready channel must use `ensureConnected()`.
- Publishing now waits for the confirm callback, not `sendToQueue`'s return value. Backpressure is the case where `sendToQueue` returns `false` but the callback still reports success.
- Most `describe` blocks use `afterEach(disableRabbitMQ)` to stop one test's env state leaking into another.
- The `enableRabbitMQ` URL in the test is masked in the source (`******localhost:5672`).
>>>>>>> core
