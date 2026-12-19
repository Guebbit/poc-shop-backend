---
source: tests/unit/kernel/events.test.ts
source_sha256: 387194068cfa045c8f1c6be4184b2e5995dd6923d61b10f6b7693bcb2e55550c
context_sha256: e2fd9566c06e8f2b76b9bb781bb0b40438c7535602727372165536982b8114a2
generated_at: 2026-12-19T12:46:34.399811+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/events.test.ts

## Purpose
Unit tests for the kernel's domain event bus (`@kernel/events`). The bus lets modules communicate without importing each other, which keeps the import graph acyclic. The tests assert the two properties that make this substitution safe: handlers are awaited before the emitter continues, and a failing handler does not break the emitting operation.

## Key elements
- **`EVENT` / `PAYLOAD`**: a real contracted event, `outbox.event_dead`, with the payload its contract requires (`eventId`, `eventName`, `aggregateId`). It is used instead of a test-only event because the bus is typed by contract, and this event belongs to the kernel's outbox, so it exists in a build with no modules.
- **`emitDomainEvent` tests**:
  - A subscriber receives `(PAYLOAD, {})`.
  - An async handler finishes before the emit promise resolves. The test hops one task with `setImmediate` and expects the order `['handler', 'emitter']`.
  - Every subscriber runs even if an earlier one throws. The emit resolves `false` instead of rejecting, and the mocked logger's `error` method is called with a message containing the event name and `{ error: <Error> }`.
  - An async handler that rejects also resolves `false` and logs the original rejection.
  - When every handler resolves, the emit resolves `true` and nothing is logged.
  - With no subscribers, the emit resolves `true`.
- **`resetDomainEvents` test**: after a reset, a previously registered handler is not called.
- **`afterEach`**: calls `resetDomainEvents()` and clears all Jest mocks so subscriptions and mock state do not leak between tests.

## Relationships
- **`src/kernel/events.ts`**: the module under test. The file imports `emitDomainEvent`, `onDomainEvent` and `resetDomainEvents` from it.
- **`src/infrastructure/adapters/logger.ts`**: replaced in this file with a mock whose `logger` exposes only an `error` function. The tests assert that the bus reports handler failures through that logger's `error` method.

## Notes
- The return value is a signal. `false` means at least one handler failed, and `true` means all settled, including the vacuous no-subscriber case. The comments say callers such as `orders` use it to decide, for example, whether to keep a refund marker standing. The `true` case is asserted separately so a `false` that never clears can be caught.
- The errors are passed under an `error` key so the logger serialises them. The comment says production drops the stack.
- The ordering test exists because a fire-and-forget bus would pass every other test here. The comments tie it to the product delete path, where the cart is emptied before the row disappears.
- The file's header comment links to `docs/understand/events-and-logging.md#the-domain-event-bus-and-what-it-is-not`.
