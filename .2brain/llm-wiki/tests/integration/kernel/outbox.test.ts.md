---
source: tests/integration/kernel/outbox.test.ts
source_sha256: fd272dc4afdf7c78a007531bd3676135570f46377437b6c053038576ef6a0036
context_sha256: 0835e97e2a94cca7c76679c807a9198faf48de2334c246a98cc16461472a9eb8
generated_at: 2026-12-14T15:41:57.079615+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/kernel/outbox.test.ts

## Purpose
Integration tests for the transactional outbox in `@kernel/outbox`, run against a real replica-set Mongo. They check that an outbox row commits or rolls back with the caller's transaction, that the relay delivers at-least-once and in order per aggregate, that failing consumers are retried and then parked as dead, and that events stuck mid-dispatch are recovered. (The recovery cases are described in the file's header comment; they fall outside the portion of the file shown here.)

## Key elements
- `setupTestDb()`: called at top level to provision the test database.
- `EVENT` (`'note.published'`): a real contracted event used throughout, because the relay rejects names the `domain-events` contract doesn't declare.
- `payload(n)`: builds a payload with `n` carried in `userId`, which subscribers read back.
- `subscribe(failWhen)`: registers an `onDomainEvent` handler that records `{ n, eventId, aggregateId }` into `seen`, and throws `'consumer down'` when `failWhen(n)` is true.
- `deadCounted()`: sums the `outboxEventsDeadTotal` metric values. The registry persists across tests, so cases compare the value before and after.
- `write(n, aggregateId)`: enqueues one event in its own committed `withTransaction`.
- `makeDue()`: sets `nextAttemptAt` to epoch and clears `lockedUntil` on pending rows, simulating the passage of time.
- `describe('enqueueOutboxEvent')`:
  - A rolled-back transaction leaves no row.
  - A plain read outside the session sees nothing until commit.
- `describe('relayOutbox')`:
  - Delivers once, with the row `_id` as `eventId` plus the aggregate id, and marks the row `published` with `publishedAt`.
  - Preserves write order within an aggregate.
  - A failing head holds back its own aggregate while other aggregates continue.
  - Skips a row rescheduled between the heads read and the claim. A `jest.spyOn` wrapper on `outboxEventModel.aggregate` (typed via `asStub`) injects the reschedule.
  - Retries with backoff, then marks the row `dead` after `NODE_OUTBOX_MAX_ATTEMPTS`.
  - Strips fields the contract doesn't know before consumers see them.
  - Unknown event names and payloads missing a required field are retried, then parked dead, and no consumer runs.
  - Announces a parked event once via `OUTBOX_EVENT_DEAD`, carrying `eventId`, `eventName` and `aggregateId`.
  - Increments the dead counter once per parked row.
  - A dead event does not block the aggregate behind it.

## Relationships
- `@kernel/outbox`: the subject under test. It supplies `enqueueOutboxEvent`, `relayOutbox`, `outboxEventModel` and `OUTBOX_EVENT_DEAD`. It also exports `announceInTransaction`, `announceWithin`, `nudgeOutbox`, `outboxCounts` and `settleOutboxNudges`, all imported here (the cases shown don't use them).
- `@kernel/events`: `onDomainEvent`, `resetDomainEvents`, `markDomainEventsWired` and `DomainEventMeta`, used to register consumers and reset the event bus between tests.
- `src/infrastructure/runtime/database.ts`: provides `withTransaction`, used to write rows inside a real Mongo transaction.
- `src/infrastructure/observability/metrics-outbox.ts`: provides `outboxEventsDeadTotal`, asserted on for the dead-event alert counter.
- `tests/support/setup-test-db.ts`, `tests/support/environment.ts` and `tests/support/stub.ts`: supply `setupTestDb`, `withEnvironmentOverrides` (used to set `NODE_OUTBOX_MAX_ATTEMPTS`) and `asStub`.

## Notes
- `beforeEach` resets the domain events and calls `markDomainEventsWired()`. A test that re-subscribes mid-case must repeat both calls, as the "failing head" test does.
- Backoff is simulated by `makeDue()` rather than real waiting.
- The header references `docs/understand/outbox.md#what-it-guarantees` for the guarantees these tests exercise.
