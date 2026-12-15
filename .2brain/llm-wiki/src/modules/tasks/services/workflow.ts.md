---
source: src/modules/tasks/services/workflow.ts
source_sha256: a952ed6e4385820dee5d4405359f85a9c82a5c0903637b9a9d734b6cfbe55dfe
context_sha256: c63d4fa2f4ee5a41777630a5b016adfc3e6c8c6d6c74181b4c92e6fc503cbaf2
generated_at: 2026-12-14T14:27:10.432983+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/workflow.ts

## Purpose
The write path for moving a task through its lifecycle: resolve, mark as spam, reopen, assign, unassign, add a note, and the staff badge's counts. Each move is a single conditional write filtered on the status the caller read, so concurrent clicks yield one success and one 409. The rules themselves (which status may go where, which stamps a move owes) live in `../domain`; this file wraps them with loading, authorization, persistence, audit, and events.

## Key elements
- **`DOORS`**: maps the status-changing doors (`resolve`, `markSpam`, `reopen`) to their domain rule and audit action.
- **`REFUSALS`**: maps each domain refusal (`already_resolved`, `already_spam`, `already_open`) to a 409 error code and i18n message key.
- **`notOpen` / `notAssigned` / `alreadyAssigned` / `notFound`**: helpers that build the standard 409/404 rejects.
- **`factsOf`**: converts a stored `TaskDocument` into the `TaskFacts` the domain rules read.
- **`present`**: returns the wire `Task` with the assignee name and the caller's actions added (via `assigneeNamesOf`, `viewerOf`, `presentTask`).
- **`loadWorkable`**: loads a task by id. It returns a 404 if the task is missing or outside the caller's jurisdiction, a 403 if the caller may not work it, and otherwise the task.
- **`superseded`**: builds the 409 `TASK_SUPERSEDED` for a reopen that collides with a newer open task on the same dedup key (`kind:linkType:linkId`), and includes the newer task's id when found.
- **`move`**: applies one door. It loads the task, runs the rule, and calls `taskRepository.moveFrom` conditional on the read status. On a lost race it retries (3 attempts total), then returns a generic 409 `CONFLICT`. On success it records an audit entry and returns the presented task.
- **`mayBeAssigned`**: checks that the proposed assignee exists, isn't deleted, and holds a role that may work the route set.
- **`assignAndAnnounce`**: assigns the task and writes the `task.assigned` outbox event in the same transaction via `announceInTransaction`.
- **`assign`**: gives an open task to a user. It rejects closed tasks (409), repeat assignment to the same person (409), and invalid assignees (422 `TASK_ASSIGNEE_INVALID`). On success it audits and presents the task.
- **`unassign`**: gives a task back in any status. A task nobody holds is a 409 `TASK_NOT_ASSIGNED`, with nothing written or audited. (Only the start of this function is visible here.)

The add-note and badge-count functions named in the module doc, and the file's exports, fall outside the visible portion.

## Relationships
- **`../domain`, `../access`, `../repository`, `../views`, `../presenter`, `../events`, `../audit`, `../model`**: sibling task-module files that supply the rules, jurisdiction and permission checks, persistence, viewer and name lookups, wire presentation, the `TASK_ASSIGNED` event, and audit action names. Of these, `src/modules/tasks/access.ts` is a graph neighbor.
- **`src/infrastructure/http/response.ts`**: `generateReject` / `generateSuccess` build all results.
- **`src/infrastructure/i18n`**: `t()` supplies localized messages.
- **`src/infrastructure/observability/audit.ts`**: `recordAudit` logs each successful move or assignment.
- **`src/infrastructure/persistence/create-repository.ts`** and **`mongo-errors.ts`**: this file imports `isObjectIdString` and `toObjectId` from the former. It uses `isDuplicateKey` from the latter to detect a reopen collision.
- **`src/kernel/access/tenant.ts`**: `DEPLOYMENT_TENANT_ID` is used for role lookup and event payloads.
- **`src/kernel/outbox.ts`**: `announceInTransaction` writes the assignment notice atomically with the assignment.
- **`src/modules/access`**: imports `accessService` from it. `mayBeAssigned` uses it to fetch the assignee's roles for the route-set check.

## Notes
- After the last lost race, `move` returns the app-wide `CONFLICT` rather than a task-state code. Every door can reach that point, and `TASK_ALREADY_OPEN` would be wrong for resolve and mark-spam.
- Assigning to yourself announces nothing, unless the caller is acting through an API key (`actorCredentialId` set), in which case the notice is sent.
- `assignedAt` is read once inside the announcement, so the receiver's dedupe key (`task-assigned:<id>:<assignedAt>`) stays stable across outbox redeliveries.
- A repeat assignment is refused before any write, so it produces no notification and no audit row.
- Tasks outside the caller's jurisdiction return 404 so as not to reveal that they exist. Tasks inside it that the caller may not work return 403.
