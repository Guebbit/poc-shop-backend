---
source: src/modules/tasks/tests/integration/system-sources.test.ts
source_sha256: d6e3e6af6cd00d2100be9f3043b086748aece6dd1a70e7073e971c41c74f1040
context_sha256: d87533304cabe43f0d8d04de1d01b22cbe908f98f956280a217f0a23e24978ac
generated_at: 2026-12-19T12:16:27.573656+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/system-sources.test.ts

## Purpose
Integration tests for the engine that opens and closes system tasks in the `tasks` module. They drive it only through its public entry points, `openSystemTask` and `clearSystemTasks`. Each call gets an `eventId` like the one the outbox stamps, and the task is read back from storage. They pin the dedup rules (a repeat touches the task, a redelivery is a no-op, two racing events open one task), the replacement of an out-of-date task, and the rule that staff closing a task first wins. The situations that other modules open are tested beside those modules.

## Key elements
- **Mocks**: the audit port is replaced via `auditPortMock()` from `@tests/ports`. `enqueueEmail` from the mailer adapter is a `jest.fn` (`mockEnqueueEmail`), so the tests assert the mail queued and send no mail.
- **`setupTestDb()`** provides the test database. `beforeEach` resets the mail mock, sets `NODE_SUPPORT_EMAIL`, resets domain events, and calls `registerModules(enabledModules)`. `afterEach` resets domain events again.
- **`opening()`**: builds a sample `SystemOpening`. It uses kind `export_failed`, route set `UserErasure`, a `user` link to the fixed `USER` ObjectId string, and a due date one day (`DAY_MS`) ahead.
- **`close()`**: calls `clearSystemTasks([TaskKind.export_failed], link)`.
- **`nextEventId()`**: returns a unique `event-N` id per call.
- **Read helpers**: `allTasks()` (oldest first), `onlyTask()` (asserts exactly one task), `eventIdsOnly()`, and `watchOpened()` (subscribes a `jest.fn` to `TASK_OPENED`).
- **Test groups**:
  - *what opens a task*: checks kind, route set, status `new`, source `system`, `openKey` of `export_failed:user:<USER>`, and the due date.
  - *what closes a task*: clearing sets status `resolved`, resolution `cleared`, `closedAt`, and removes `openKey`. Clearing a task that staff already closed changes nothing and keeps its notes.
  - *dedup*:
    - A repeat increments `seenCount`, and `task.opened` fires once.
    - A notice whose handler failed is retried on the next `relayOutbox()` after `nextAttemptAt` is reset.
    - A redelivered `eventId` is ignored, even after the task closed.
    - A situation that returns after closing opens a new task.
    - Two racing opens give one task with `seenCount` 2.
    - `eventIds` is capped at 20 after 25 opens.
  - *replacing the open task*: with `{ replaceOpen: { note } }`, the old task is closed as `cleared` with the note, and a fresh task opens. Audit actions `SYSTEM_TASK_CLEARED` and `SYSTEM_TASK_OPENED` are emitted. Without the option, or when the message is unchanged, the open task is only touched. When nothing is open, a task is simply opened. Redelivering the replacement's own event, or the original's, leaves the replacement open.

## Relationships
- Exercises `src/modules/tasks/services/system.ts` (`openSystemTask`, `clearSystemTasks`) and the `SystemOpening` type from `src/modules/tasks/domain`.
- Reads and writes through `taskModel` (`src/modules/tasks/model.ts`). It also uses `taskRepository` from `src/modules/tasks/repository.ts` to append a note to a task before staff close it.
- Uses `TASK_OPENED` from `src/modules/tasks/events.ts` with `onDomainEvent` and `resetDomainEvents` from `@kernel/events`. Uses `outboxEventModel`, `relayOutbox` and `settleOutboxNudges` from `@kernel/outbox` to check delivery and retry.
- `registerModules` (`@kernel/registry`) is called with `enabledModules` from `src/modules.ts`, so module event handlers are wired during the tests.
- Checks audit actions from `src/modules/tasks/audit.ts`, observed through the mocked `@infrastructure/observability/audit` port.
- Takes `DAY_MS` from `@domain-primitives/time` and the `TaskKind`, `TaskLinkType`, `TaskResolution` and `TaskStatus` enums from `@types`.

## Notes
- The audit port is swapped out with `jest.mock`, not spied on. The cases attach `observePort` to `emitAuditEvent` only where they assert on audit calls.
- Event ids are plain strings from a module-level counter, not real outbox rows. The outbox is still used for the `task.opened` notice delivery tests.
