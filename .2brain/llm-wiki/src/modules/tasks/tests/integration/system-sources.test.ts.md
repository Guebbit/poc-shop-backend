---
source: src/modules/tasks/tests/integration/system-sources.test.ts
source_sha256: 76ec1e2deb585d5c8ac82fbf8ac62bc6e691cf8bbe724e42eff0ae04cc2bad12
context_sha256: e4209404f2e82ec4133ec7115848060c5980b84b4a6fbd86cee224a48d916b23
generated_at: 2026-12-14T14:30:24.584441+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/system-sources.test.ts

## Purpose
Integration test for the engine that opens and closes system tasks, using the tasks module's own situation, a failed account export. It runs the way production does: real modules are registered, a producer's domain event is emitted with an outbox-style `eventId`, and the resulting task is read back from MongoDB. It pins what opens a task, what clears it, the dedup behavior, and that staff closing a task first wins.

## Key elements
- **Mocks**: `@infrastructure/observability/audit` is replaced with `auditPortMock()` from `@tests/ports`. `@infrastructure/adapters/mailer` is mocked so only `enqueueEmail` (`mockEnqueueEmail`) is a `jest.fn`. The cases assert which mail was enqueued.
- **`setupTestDb()`**: provides the database.
- **`beforeEach` / `afterEach`**: reset the mail mock, set `NODE_SUPPORT_EMAIL`, call `resetDomainEvents()`, and run `registerModules(enabledModules)`.
- **Helpers**:
  - `USER`: a random ObjectId string.
  - `nextEventId()`: yields `event-N` ids.
  - `allTasks()`: every task, oldest first.
  - `onlyTask()`: asserts exactly one task exists and returns it.
  - `eventIdsOnly()`: the task's remembered `eventIds`.
  - `watchOpened()`: a `jest.fn` subscribed to `TASK_OPENED`.
- **`describe('what opens a task')`**:
  - `account.export_failed` opens one task with `kind` `export_failed`, `routeSet` `UserErasure`, status `new`, source `system`, an `openKey` and a `dueAt`.
  - The task's `work` field is `users/<userId>`.
  - `account.export_ready` opens nothing.
- **`describe('what closes a task')`**:
  - A later `account.export_ready` resolves the task as `cleared`, sets `closedAt` and removes `openKey`.
  - It is a no-op on a task staff already resolved, and the staff notes are kept.
- **`describe('dedup')`**:
  - A repeat touches the task (`seenCount` 2) and the opened announcement fires once.
  - A `TASK_OPENED` handler that fails once is retried on the next `relayOutbox()` pass, after the outbox row's `nextAttemptAt` is reset.
  - A redelivery of the same `eventId` is ignored, even after the task closed.
  - The same situation returning after a close opens a new task.
  - Two racing events open one task.
  - Only the last 20 event ids are remembered (25 emitted).
- **`describe('replacing the open task of a situation')`**: calls `openSystemTask(exportFailedOpening(...), { eventId }, { replaceOpen: { note } })`. The old task is closed as `cleared` with the note, and the new task opens in its place. The audit actions `SYSTEM_TASK_CLEARED` and `SYSTEM_TASK_OPENED` are both emitted. Without the option, the open task is only touched. This block is cut off in the visible content.

## Relationships
- Registers the real modules via `registerModules` (`@kernel/registry`) with `enabledModules` from `src/modules.ts`.
- Drives the engine through `emitDomainEvent`, `onDomainEvent` and `resetDomainEvents` from `@kernel/events`.
- Uses `outboxEventModel`, `relayOutbox` and `settleOutboxNudges` from `@kernel/outbox` to check delivery of the opened-task notices.
- Calls `openSystemTask` (`services/system`) and `exportFailedOpening` (`domain`) directly in the replace cases.
- Reads and writes state through `taskModel` and `taskRepository` (the latter is used to append a note to a task).
- Uses `tasksAuditActions` from the tasks `audit.ts`, with `observePort` on the mocked audit port.
- Imports `TASK_OPENED` from the tasks `events.ts`, and `TaskKind`, `TaskResolution` and `TaskStatus` from `@types`.
- Uses `setEnvironment` from `tests/support/environment.ts`.

## Notes
- The audit port is replaced rather than spied on, which is why the `jest.mock` factory uses `jest.requireActual` on `@tests/ports`.
- Only the opener cases that pass an `eventId` go through the outbox stamping. The `account.export_ready` closers are emitted without one.
- `it.each` tables currently hold a single row each, which suggests the file is structured to take more system sources.
