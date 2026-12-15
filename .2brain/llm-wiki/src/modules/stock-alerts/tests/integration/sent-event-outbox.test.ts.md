---
source: src/modules/stock-alerts/tests/integration/sent-event-outbox.test.ts
source_sha256: 479674003f291fa968df7a732c2a2d86b86e2c94ecbc6711ef0bb5e126749762
context_sha256: ddbc20d6810251f258e5d4cf20a3010c824646f109dc072f27dc5285ffe24f1e
generated_at: 2026-12-14T14:20:23.281981+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/tests/integration/sent-event-outbox.test.ts

## Purpose
Integration test that checks a `stock_alert.sent` event goes through the outbox and is delivered when its `titles` payload is an empty object. The event contract requires `titles`, and a hard-deleted product leaves it empty. The row must still validate and be relayed. (The file header points to `docs/modules/stock-alerts.md#the-sweep`.)

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `beforeEach`: calls `resetDomainEvents()` and then `markDomainEventsWired()`, so each test starts with a clean, "wired" event registry.
- `afterAll`: calls `resetDomainEvents()` to clean up.
- Single test, "delivers an event whose `titles` is empty":
  - Registers a handler with `onDomainEvent(STOCK_ALERT_SENT, ...)` that collects delivered facts.
  - Inside `withTransaction`, calls `enqueueOutboxEvent(STOCK_ALERT_SENT, { userId: 'u-1', productId: 'p-1', titles: {} }, 'u-1', session)`.
  - Asserts `relayOutbox()` matches `{ published: 1, retried: 0 }`.
  - Asserts the handler received exactly `[{ userId: 'u-1', productId: 'p-1', titles: {} }]`.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): supplies `setupTestDb`, the DB fixture.
- `@infrastructure/runtime/database`: supplies `withTransaction`, which provides the `session` passed to the enqueue call.
- `@kernel/events`: supplies `onDomainEvent`, `resetDomainEvents` and `markDomainEventsWired`, which handle subscription and registry state.
- `@kernel/outbox`: supplies `enqueueOutboxEvent` (writes the event row) and `relayOutbox` (publishes pending rows and returns counts).
- `../../events` (`src/modules/stock-alerts/events.ts`): supplies the `STOCK_ALERT_SENT` event definition.

## Notes
- A `published: 1, retried: 0` result means the empty `titles` object did not fail validation and did not cause a retry.
- `resetDomainEvents()` runs before each test and after the whole file, so handler registrations do not leak between tests or into other files.
