---
source: tests/unit/kernel/events.test.ts
generated_at: 2026-12-15T06:44:28.785601+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/events.test.ts

## Purpose
Unit tests for the kernel's domain event bus (`@kernel/events`). The bus lets two modules communicate without importing each other, which keeps the import graph acyclic. The tests assert the two properties that make this substitution safe: handlers are awaited before the emitter continues, and one failing handler doesn't take down the emitting operation.

## Key elements
- **`EVENT` / `PAYLOAD`**: a real contracted event, `outbox.event_dead`, with the payload its contract requires. It belongs to the kernel's outbox, so it exists in a build with no module. Using it avoids a test-only event type, because the bus is typed by contract.
- **`afterEach`**: calls `resetDomainEvents()` and `jest.clearAllMocks()` so subscriptions and mock state don't leak between tests.
- **`describe('emitDomainEvent')`** covers:
  - A subscriber receives `(PAYLOAD, {})`.
  - `emit` resolves only after an async handler finishes. The test uses `setImmediate` and checks the order is `['handler', 'emitter']`.
  - A throwing handler doesn't stop later subscribers. `emit` resolves `false` rather than rejecting, and `logger.error` is called with a message containing the event name and `{ error: <Error> }`.
  - An async handler that rejects also resolves `false`. The actual rejection error is what gets logged.
  - It resolves `true`, with no error logged, when all handlers succeed.
  - It resolves `true` when nothing is subscribed.
- **`describe('resetDomainEvents')`**: after a reset, a previously registered handler is no longer called.

## Relationships
- **`src/kernel/events.ts`**: the module under test. The file imports `emitDomainEvent`, `onDomainEvent` and `resetDomainEvents` from it.
- **`src/infrastructure/adapters/logger.ts`**: replaced in this file by a mock whose `logger` is `{ error: jest.fn() }`. The tests use it to check that handler failures are logged.

## Notes
- The boolean result of `emitDomainEvent` is the signal to callers. `true` means every handler settled. `false` means at least one threw or rejected, and the emit itself still succeeded. A comment says `orders` reads this to keep a refund marker standing.
- The error is logged under an `error` key so the logger serialises it. A comment says production drops the stack.
- The ordering test is described as guarding the product delete path, where the cart must be emptied before the row disappears. A fire-and-forget bus would pass every other test here.
- The file links to `docs/understand/events-and-logging.md#the-domain-event-bus-and-what-it-is-not`.
