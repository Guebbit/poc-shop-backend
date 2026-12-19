---
source: src/modules/tasks/services/system.ts
source_sha256: 4fac8e18c095df99b43b9c12dd5e6db6295feb339a909790e0bc8c0e0924849c
context_sha256: b590fec5052b7efea056cce00164485c788699d786ef5975dfd0dfd42d6374d0
generated_at: 2026-12-19T12:15:46.298417+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/system.ts

## Purpose
Service for tasks the system opens and closes on its own, regardless of which module owns the situation. A producer's event opens (or touches) one task per situation. The event that ends the situation closes it as `cleared`. Both halves are idempotent. A redelivered event (same `eventId`) changes nothing. Two racing events open one task, because `openKey` is unique. A clearing event on a task staff already closed is a no-op.

## Key elements
- **`openSystemTask(opening, meta, options?)`**: Opens one task for a situation, or stamps the already-open one as seen again.
  - It builds `openKey` with `openKeyOf(kind, link)`.
  - If `meta.eventId` was already seen (`taskRepository.sawEvent`), it does nothing.
  - Otherwise it inserts the task with `taskRepository.insertSystem` inside `announceInTransaction`. The `task.opened` outbox row commits together with the task.
  - If the insert hits a duplicate key (`isDuplicateKey`), the whole transaction rolls back and the call falls back to `touchOpen`.
  - After the commit it records a `SYSTEM_TASK_OPENED` audit line.
- **`OpenSystemTaskOptions.replaceOpen`**: `{ note }`.
  - If the open task for the same key has a different `message`, it is closed as `cleared` with the note and the new task is opened in the same transaction. The cleared task is audited after the commit.
  - If the message is the same, the task is only touched, so staff keep it and its assignee.
  - The check runs after the redelivery check.
- **`clearSystemTasks(kinds, link, note?)`**: Closes open tasks of the given kinds on one record as `cleared`. It matches on `openKey $in` the keys built for each kind. It does no permission check, because an ending is a fact and not a request.
- **`clearMatching(filter, note?)`** (private): Finds open system tasks with `findOpenSystem`, closes each one, and audits each close that succeeded.
- **`closeSystemTask`** (private): Closes a task with one conditional write via `taskRepository.moveFrom(id, status, clear(now))`. If it won, it appends an optional system note (no author) with `appendNote`. It returns `null` if staff moved the task first.
- **`clearOpenByKey`** (private): Finds the open task for a key in the given session and closes it.
- **`auditCleared`** (private): Records `SYSTEM_TASK_CLEARED` under `systemCallerContext('Task')`.

## Relationships
- **`../repository`**: All persistence goes through `taskRepository`: `sawEvent`, `findOpenByKey`, `findOpenSystem`, `insertSystem`, `touchOpen`, `moveFrom`, `appendNote`.
- **`../domain`**: Supplies `openKeyOf`, `clear` (the transition to `cleared`) and the `SystemOpening` type.
- **`../events`**: Supplies `TASK_OPENED` and `taskFactOf`, used to build the outbox event payload.
- **`@kernel/outbox`**: `announceInTransaction` writes the event row in the same transaction as the insert.
- **`@kernel/events`**: Supplies the `DomainEventMeta` type, whose `eventId` is the idempotency key.
- **`@kernel/permissions`**: `systemCallerContext('Task')` gives the audit caller identity.
- **`@infrastructure/observability/audit`** and **`../audit`**: `recordAudit` and `tasksAuditActions`.
- **`@infrastructure/persistence/mongo-errors`**: `isDuplicateKey` detects a lost race.
- **`../model`**: Supplies the `TaskDocument` type.
- **`src/modules/tasks/tests/integration/system-sources.test.ts`**: Integration test that covers this behavior.

## Notes
- Audit lines are written only after the transaction commits, so a rolled-back task is never audited.
- The duplicate-key catch wraps the whole transaction, so a lost race rolls back its outbox row as well.
- The redelivery check runs before `replaceOpen`, so a redelivered event can never close the task its first delivery opened.
- Without a `meta.eventId`, the redelivery check is skipped and treated as "not seen".
- In `replaceOpen` mode the current task is read outside the transaction to compare messages. The close is then re-read inside the transaction.
- `clearMatching` does not run in a transaction and emits no outbox event. It only closes tasks and audits each close.
- Per its doc comment, the module is documented further in `docs/modules/tasks.md#system-tasks`.
