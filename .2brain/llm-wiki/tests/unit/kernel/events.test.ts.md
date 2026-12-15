---
source: tests/unit/kernel/events.test.ts
generated_at: 2026-12-14T16:32:51.760771+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/events.test.ts

## Purpose
Unit tests for the kernel domain event bus (`emitDomainEvent`, `onDomainEvent`, `resetDomainEvents`). The bus lets modules communicate without importing each other, so this file pins the two properties that make it a safe substitute for a direct call: handlers are awaited before the emitter continues, and a failing handler does not break the emitting operation.

## Key elements
- **`EVENT` / `PAYLOAD`**: a real contracted event, `'outbox.event_dead'`, with a matching payload (`eventId`, `eventName`, `aggregateId`). It is used instead of a test-only event because the bus is typed by the contract. The event belongs to the kernel's outbox, so it exists even in a build with no module.
- **`jest.mock` of the logger**: replaces `logger` with `{ error: jest.fn() }` so error logging can be asserted.
- **`afterEach`**: calls `resetDomainEvents()` and `jest.clearAllMocks()` to isolate tests.
- **`describe('emitDomainEvent')`** covers these cases:
  - A subscriber receives `(PAYLOAD, {})`.
  - `emit` resolves only after an async handler finishes. Order is `['handler', 'emitter']`, using `setImmediate` rather than a timer.
  - All subscribers run even if one throws synchronously. `emit` resolves `false`, and `logger.error` is called with a message containing the event name and `{ error: <Error> }`.
  - A rejected async handler does not make `emit` reject. It resolves `false`, and the logged error carries the original message.
  - `emit` resolves `true` when every handler succeeds, with no error logged.
  - `emit` resolves `true` when nothing subscribes.
- **`describe('resetDomainEvents')`**: after a reset, previously registered handlers are not invoked.

## Relationships
- **`src/kernel/events.ts`**: the module under test, imported via the `@kernel/events` alias.
- **`src/infrastructure/adapters/logger.ts`**: mocked via `@infrastructure/adapters/logger` and replaced with `{ error: jest.fn() }`. The tests assert that handler failures are reported through the mocked logger.

## Notes
- The boolean result of `emit` is a "settled" signal, not an error channel. `false` means at least one handler failed. Per the comments, the `orders` module reads it to keep a refund marker standing. A clean emit must return `true`, or such markers would stay forever.
- The error is logged under an `error` key so the logger serialises it. The comment adds that production drops the stack.
- The ordering test guards the product delete path, where the cart must be emptied before the row disappears. A fire-and-forget bus would pass the other tests, so this one is the key guard.
- The design rationale is in `docs/understand/events-and-logging.md`.
