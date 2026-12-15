---
source: src/modules/tasks/tests/integration/workflow.test.ts
source_sha256: b53711660c346f73494dfffd098a2b734cb0a8feb5fd1696c8fba2b1834ba439
context_sha256: ec748c1062de2e7ff378a19401ab6271c10630d855976074a7695a38c19ae9ae
generated_at: 2026-12-14T14:30:42.343430+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/workflow.test.ts

## Purpose
Integration tests for the doors that move a task through its lifecycle: resolve, markSpam, reopen, assign, unassign, note, plus the staff badge. They pin the stamps each move owes (`closedAt`, `resolution`, `respondedAt`, the dedup `openKey`), the 409 returned on repeats, the reopen collision, jurisdiction (out-of-set tasks are 404), and the audit row each move writes.

## Key elements
- **Setup**: `setupTestDb()` provisions the DB; `afterEach` calls `jest.restoreAllMocks()`. The audit port module is replaced via `jest.mock` with `auditPortMock()` from `@tests/ports`.
- **Callers**: `admin` (holds every set) and `support` (works contact messages but is outside the account-review jurisdiction), both built with `callerContextAs`.
- **Helpers**:
  - `fileContact()` creates a visitor contact message via `taskService.create`.
  - `openFailedExportTask(link)` creates an open system task (`export_failed`, route set `UserErasure`) with an `openKey` and `dueAt` through `taskRepository.create`.
  - `stored(id)` and `storedField(id, key)` read the task back from storage.
- **`resolve` tests**:
  - Sets status `resolved`, `resolution: 'staff'`, and stamps `closedAt` and `respondedAt`.
  - Releases `openKey`.
  - A repeat returns 409 `TASK_ALREADY_RESOLVED` and leaves `closedAt` unchanged.
  - Spam can be resolved while keeping the original `closedAt`.
  - Of two concurrent resolves, exactly one succeeds.
  - An unknown id returns 404.
- **`markSpam` tests**: A resolved task becomes spam without touching `respondedAt`; a repeat returns 409 `TASK_ALREADY_SPAM`.
- **`reopen` tests**:
  - An unassigned task reopens as `new`, clearing `closedAt` and `resolution`.
  - An assigned task reopens as `in_progress`.
  - The `openKey` is restored and `dueAt` kept.
  - An open task returns 409 `TASK_ALREADY_OPEN`.
  - If a newer task holds the key, 409 `TASK_SUPERSEDED` with `details.taskId` naming the newer task.
- **Race-loss block**: With `taskRepository.moveFrom` mocked to return `null`, `resolve`, `markSpam` and `reopen` each answer the app-wide 409 `CONFLICT`. `moveFrom` is called 3 times (first read plus two re-reads).
- **`jurisdiction` tests**: `support` gets 404 on read and resolve of a system task, and the task stays `new`. System tasks are hidden from `support`'s `search` but visible to `admin`. `support` can work contact messages.
- **`assign and unassign` tests** (visible portion):
  - Assigning writes a `task.assigned` outbox row with `assigneeId` in the payload.
  - Self-assignment by a person announces nothing.
  - A key-based assignment (`actorCredentialId: 'key-1'`) is announced when made for the person who minted it.

## Relationships
- Drives `taskService` (`@modules/tasks/services`) and uses `taskRepository` for fixtures, stored-state reads and the `moveFrom` spy.
- Reads `outboxEventModel` from `@kernel/outbox` to check the outbox rows written by assignment.
- Imports `tasksAuditActions` (`@modules/tasks/audit`) and the mocked `@infrastructure/observability/audit` port for the audit-row assertions; that part of the file is not visible here.
- Uses `createUser` from `@modules/users/tests/factories` to make support workers.
- Uses `setupTestDb`, `observePort`, `callerContextAs`, and `asReject`/`asSuccess` from `tests/support/*`.
- Types and enums come from `@modules/tasks/model` (`TaskDocument`) and `@types` (`TaskKind`, `TaskLinkType`, `TaskSource`, `TaskStatus`).

## Notes
- The audit port is replaced with a mock, not spied on (see `tests/support/ports.ts`).
- Lost-race handling must surface the generic `CONFLICT` code, never a task-state code.
- Tests use `String(task._id)` throughout, since ids are ObjectIds.
