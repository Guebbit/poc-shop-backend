---
source: src/modules/users/tests/integration/erasure-announce.test.ts
source_sha256: 62b88ad36bfc5425371de7da630f45e93e9d29e8c45126b7ec75fdf17de700a0
context_sha256: 7cdf95c48a522836ec8e639ca8ee5b958969cc6a86faf1cf9dc599a3553700b0
generated_at: 2026-12-14T14:43:32.956017+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/erasure-announce.test.ts

## Purpose
Integration tests for the `user.erased` outbox event. They check that the event is written in the erasure transaction on every hard-delete path, is absent when the erasure is abandoned or is only a soft delete, and that the analytics provider is told to forget the erased user id. PostHog is never called; `forget` is spied on the resolved provider.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `erasedRows()`: returns plain (`lean`) outbox rows named `user.erased`.
- `DAY_MS`: one day in ms, used to put `purgeAt` before or after now.
- `scheduled(email, purgeAt)`: creates a user and schedules own-deletion via `accountUserService.scheduleOwnDeletion`.
- `afterEach`: restores mocks and calls `resetDomainEvents()`.
- Test cases in `describe('user.erased')`:
  - Admin hard delete (`userService.removeById(id, true, admin)`) writes exactly one row with `aggregateId` and `payload.userId` set to the user id.
  - Scheduled purge (`eraseScheduledDeletion`, system caller) with `purgeAt` in the past writes exactly one row.
  - Lost purge claim (`purgeAt` in the future) returns `false`, writes no row, and leaves the user document in place.
  - Soft delete (`removeById(..., false, ...)`) writes no row.
  - Provider forgets: after a hard delete and `settleOutboxNudges()`, `forget` is called exactly once with the user id.
  - Provider failure: `forget` rejects, but `removeById` still succeeds. The outbox row stays `pending` with `attempts: 1`, so the erasure is retried.

## Relationships
- `@kernel/outbox`: provides `outboxEventModel` (queried for rows) and `settleOutboxNudges` (awaited so the delivery attempt finishes before assertions).
- `@kernel/events`: `markDomainEventsWired`, `onDomainEvent` and `resetDomainEvents` control the event bus in the tests.
- `modules/users/module`: the default export `usersModule` is imported and its `subscribe()` is called in the two analytics tests to register the module's subscriptions.
- `@infrastructure/observability/analytics`: `resolveAnalyticsProvider()` supplies the provider whose `forget` is spied on.
- `userService` (`services/index`): the admin `removeById` path under test.
- `accountUserService` (`friends/account`): `scheduleOwnDeletion` and `eraseScheduledDeletion`, the self-service purge path.
- `userModel` (`model`): used to confirm the user document still exists after a lost claim.
- `@kernel/permissions` (`systemCallerContext`) and `tests/support/callers` (`callerContextAs`): build caller contexts.
- `tests/factories` (`createUser`) and `tests/support/setup-test-db`: provide fixtures and the database.

## Notes
- The two analytics tests call `markDomainEventsWired()` and `usersModule.subscribe()` themselves. The row-writing tests do not, so they check only the outbox rows.
- The failure test registers an unrelated `onDomainEvent('user.erased', ...)` listener so the failure can be attributed to the provider and not the bus.
