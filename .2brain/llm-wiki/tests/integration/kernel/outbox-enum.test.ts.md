---
source: tests/integration/kernel/outbox-enum.test.ts
source_sha256: 04ec337e60055c39dad25078ed8eab238646f9eea9b97425058332182e88394b
context_sha256: e79594a89f7000533713d8d44ca7c8e5e3d9e3e5d3113cae9387fe12710e8298
generated_at: 2026-12-14T15:41:47.677354+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/kernel/outbox-enum.test.ts

## Purpose
Integration test checking that the outbox relay refuses an event whose payload has a value outside its enum, treating it like any malformed row. It was split out of `outbox.test.ts` because notes' events carry no enum, so this case needs an `account` event. It is tagged `// requires-module: account` and references `docs/understand/outbox.md#what-it-guarantees`.

## Key elements
- `setupTestDb()`: called at top level to prepare the test database.
- `beforeEach`: calls `resetDomainEvents()` then `markDomainEventsWired()`.
- `afterAll`: calls `resetDomainEvents()` to clean up.
- Test `retries it, then parks it dead, and no consumer runs`:
  - Runs inside `withEnvironmentOverrides({ NODE_OUTBOX_MAX_ATTEMPTS: '2' }, ...)`.
  - Registers a consumer for `account.sessions_revoked` that records facts in a `seen` array.
  - Inserts an outbox row via `outboxEventModel.create` with payload `{ userId: '1', reason: 'because' }`, `aggregateId: 'agg-1'`, and `nextAttemptAt: new Date(0)`. The `reason` value is the out-of-enum one.
  - First `relayOutbox()` is expected to report `retried: 1, dead: 0`.
  - The test then resets the pending row with `updateMany`, setting `nextAttemptAt` back to epoch and unsetting `lockedUntil`, so it is immediately due again.
  - Second `relayOutbox()` is expected to report `retried: 0, dead: 1`.
  - Finally asserts the stored row has `status: 'dead'` and `attempts: 2`, and that `seen` is empty.

## Relationships
- `src/kernel/outbox.ts`: supplies `relayOutbox` (the code under test) and `outboxEventModel` (used to seed and inspect rows).
- `src/kernel/events.ts`: supplies `onDomainEvent`, `resetDomainEvents` and `markDomainEventsWired`, which isolate the event registry and register the consumer used to prove it never runs.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, imported via the `@tests/setup-test-db` alias.
- `tests/support/environment.ts`: provides `withEnvironmentOverrides`, imported via the `@tests/environment` alias, used to cap max attempts at 2.

## Notes
- The test depends on the `account` module being present (`requires-module: account`).
- Because attempts are capped at 2, one relay pass retries and the second parks the row dead. The manual `updateMany` makes the backoff delay and lock irrelevant to the second pass.
