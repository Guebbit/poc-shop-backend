---
source: src/modules/account-tasks/tests/integration/openings.test.ts
source_sha256: 136e996cd18e6ee55588990a3d71b90b28a173c9f7970e3fd1f32309ef39b715
context_sha256: 812e849f7904e3747729c6b9b34faafa1429a5a21c517de856acb91b81241840
generated_at: 2026-12-19T11:11:40.872898+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account-tasks/tests/integration/openings.test.ts

## Purpose
Integration test for the account-tasks module's to-do behavior. It registers the real enabled modules, emits `account.export_failed` and `account.export_ready` domain events the way production does, and reads the resulting tasks back through the tasks factories. A failed export opens one to-do per person, and a later ready export closes it.

## Key elements
- **Mocks**
  - The audit port is replaced with `auditPortMock()` from `@tests/ports`.
  - `enqueueEmail` from the mailer is replaced with a `jest.fn()`, so the mail queue is checked and no mail is sent. `beforeEach` resets it to resolve `undefined`.
- **`setupTestDb()`**: provides the test database.
- **`beforeEach` / `afterEach`**
  - `beforeEach` sets `NODE_SUPPORT_EMAIL`, resets domain events, and calls `registerModules(enabledModules)`.
  - `afterEach` resets domain events again.
- **`USER`**: a generated ObjectId string used as the default account.
- **`nextEventId()`**: returns `event-N` ids, standing in for the outbox row ids the relay would stamp.
- **`exportFails(userId?)`**: emits `account.export_failed` with a fresh `exportId` and an `eventId`.
- **`exportIsReady(userId?)`**: emits `account.export_ready` with a fresh `exportId` and no `eventId`.
- **`allTasks` / `onlyTask`**: `allTasks` is `findAllTasks`. `onlyTask` asserts that exactly one task exists and returns it.
- **Test cases**
  - `account.export_failed`:
    - Opens one `export_failed` task. It has `routeSet` `UserErasure`, status `new`, source `system`, and a `dueAt` date.
    - Sets `work` to `users/<id>` and `link` to `{type: 'user', id}`.
    - A second failure for the same person touches the open task (`seenCount` 2) instead of opening a new one.
    - A different person gets their own task.
  - `account.export_ready`:
    - Opens nothing.
    - Closes that person's open task as `resolved` with resolution `cleared`.
    - Leaves another person's task open.

## Relationships
- `@kernel/events` supplies `emitDomainEvent` and `resetDomainEvents`.
- `@kernel/registry` supplies `registerModules`, which the test calls with `enabledModules` from `src/modules.ts`.
- `@kernel/outbox` supplies `settleOutboxNudges`, awaited after the duplicate failure before `seenCount` is checked.
- `@infrastructure/adapters/mailer` is mocked and not exercised for real.
- `src/modules/tasks/tests/factories.ts` supplies `findAllTasks` for reading tasks from storage.
- `src/types/index.ts` (imported as `@types`) supplies the `TaskKind`, `TaskStatus` and `TaskResolution` enums.
- `tests/support/setup-test-db.ts` and `tests/support/environment.ts` supply `setupTestDb` and `setEnvironment`.

## Notes
- Only `exportFails` passes an `eventId`. The module doc says this mirrors the id the outbox stamps. `exportIsReady` does not pass one.
- The tests read the to-do through the tasks module's factories rather than through the account-tasks module.
- Only the audit port and the mailer are mocked. The modules and events are the real ones.
