---
source: tests/integration/kernel/outbox-bus-failure.test.ts
source_sha256: 848721f0ca5295df5a71f2a3de3615331d8c17a3042625bfbad5b1283f574bf6
context_sha256: 5fc02956b7b47d60ecbece76dbeb2934a007ef490b6d0cd6671a21b7dc3f3baa
generated_at: 2026-12-14T15:41:41.086073+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/kernel/outbox-bus-failure.test.ts

## Purpose
Integration test verifying that when the event bus itself rejects during an outbox relay, the outbox row records the failure reason in `lastError` and is rescheduled, rather than failing anonymously. It covers a case that `emitDomainEvent` never produces on its own.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `jest.mock('@kernel/events', ...)`: partial mock that keeps the real module via `requireActual`. It replaces only `emitDomainEvent` with a mock that always rejects with `Error('bus broke')`, and makes `domainEventsWired` return `true`.
- Test `'records the rejection message in lastError and reschedules'`:
  1. Inside `withTransaction`, enqueues a `note.published` event (`noteId: 'n-1'`, `userId: 'u-1'`, `title: 'A note'`) with aggregate id `'agg-1'`.
  2. Calls `relayOutbox()` and expects the result to match `{ retried: 1 }`.
  3. Reads the row via `outboxEventModel.findOne().lean()` and expects `status: 'pending'` and a `lastError` containing `'bus broke'`.

## Relationships
- `@kernel/outbox`: supplies `enqueueOutboxEvent`, `relayOutbox` (the code under test) and `outboxEventModel` (used to inspect the stored row).
- `@infrastructure/runtime/database`: supplies `withTransaction`, which provides the session passed to `enqueueOutboxEvent`.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb` for the database lifecycle.
- `@kernel/events`: partially mocked so the relay's bus call rejects.

## Notes
- The mock only replaces `emitDomainEvent`, so the rest of the kernel still loads.
- A rejected event leaves the row `pending` (rescheduled, counted as `retried`) rather than marking it failed.
