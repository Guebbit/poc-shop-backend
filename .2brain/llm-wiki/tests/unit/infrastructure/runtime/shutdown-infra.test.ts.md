---
source: tests/unit/infrastructure/runtime/shutdown-infra.test.ts
source_sha256: e37f8a707dde8d1d9ee3ab63c7a16262f216d8d7a4b0df50df091db1c315cf99
context_sha256: 85704e2420e8f362fa6fe342cf9a4a9b50240252eddcb227cfffaf4d69b67120
generated_at: 2026-12-14T16:30:35.125629+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/shutdown-infra.test.ts

## Purpose
Unit test for `shutdownInfra` from `server-lifecycle`. It verifies the order in which the stores close during shutdown. All adapters are stubbed with `jest.mock`, because the test targets the sequence and a real adapter would hide it.

## Key elements
- **Module mocks**: stubs `queue`, `database`, `cache`, `pubsub`, `idempotency` (`settleIdempotencyMarks` resolves immediately by default), `limits-redis`, `i18n` (`stopLocaleOverrideRefresh`), `observability/analytics` (`shutdownAnalytics`) and `otel-sdk` (`shutdownTracing`).
- **`calls: string[]`**: a log reset in `beforeEach`. The `stopQueue`, `stopPubSub` and `stopDatabase` mocks push `'queue stopped'`, `'pub/sub stopped'` and `'database stopped'` into it.
- **Test cases** (`describe('shutdownInfra')`):
  - The caller's `settleInFlight` callback (second argument) finishes before the queue and database close. It is called with a number.
  - The `settleModules` callback (third argument) finishes before the queue closes. It is called with `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS * SHUTDOWN_SHARES.modules`.
  - `settleIdempotencyMarks` finishes before the queue, pub/sub and database close.
  - With no settle callbacks, the order is queue, then pub/sub, then database.
  - Pub/sub closes after the queue and before the database.

## Relationships
- Imports `shutdownInfra` and `SHUTDOWN_SHARES` from `server-lifecycle.ts`, the unit under test.
- Reads `serverConfig().NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS` from `config.ts` to compute the expected budget passed to the modules settle.
- Stubs `stopQueue` (`queue.ts`), `stopPubSub` (`pubsub.ts`), `stopDatabase` (`database.ts`) and `settleIdempotencyMarks` (`idempotency.ts`). It records or asserts on their call order.
- The cache, limits-redis, i18n, analytics and otel mocks are present only so `shutdownInfra` can run. Their calls are not asserted.

## Notes
- The pub/sub ordering exists because a queue job can still publish a notification while it finishes, so the publish must find its socket open.
- Calls to the cache, limits-redis, i18n, analytics and tracing stubs are not recorded in `calls`, so the tests do not check their position in the sequence.
