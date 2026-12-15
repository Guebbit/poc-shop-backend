---
source: src/modules/tasks/services/system.ts
source_sha256: ca39fb3e67ead39568ed426d10b1d160b466357ae98c97bc866077939c4bd30d
context_sha256: 0d6f6da08f91e5441fd27da225264513508df46f3738110bd2af393fa3cec073
generated_at: 2026-12-14T14:26:50.137701+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/system.ts

## Purpose
Opens and closes tasks that the system itself manages, regardless of who owns the underlying situation. A producer's event opens (or touches) one task per situation. The event that ends the situation closes it as `cleared`. Both halves are idempotent: a redelivered event (same `eventId`) changes nothing, racing events open a single task (unique `openKey`), and clearing a task staff already closed is a no-op.

## Key elements
- `OpenSystemTaskOptions` – options for opening; `replaceOpen: { note }` closes an open task of the same situation as `cleared` (with the note) and opens a new one in the same transaction, but only if the message differs. If the message is the same, the task is only touched.
- `openSystemTask(opening, meta, options?)` – derives `openKey` from `openKeyOf(kind, link)`, then:
  - If `meta.eventId` was already seen (`sawEvent`), does nothing.
  - Otherwise opens the task inside `announceInTransaction`: it optionally clears the old one, calls `insertSystem`, and emits `task.opened` through the outbox.
  - After commit, writes audit lines (`SYSTEM_TASK_OPENED`, plus `SYSTEM_TASK_CLEARED` if a task was replaced).
  - A duplicate-key error (lost race) falls back to `touchOpen`.
- `clearSystemTasks(kinds, link, note?)` – exported door for modules that own a situation's ending. It closes open tasks of the given kinds on one record, with no permission check.
- `systemTasks` – event handlers subscribed by `module.ts`:
  - `onExportFailed` opens an export-failed task, with `work` set to the staff user page.
  - `onExportReady` clears open `export_failed` tasks whose `subjectId` is the user.
- Internal helpers:
  - `closeSystemTask` – one conditional write via `moveFrom` with `clear(now)`, then an optional system note via `appendNote`.
  - `clearOpenByKey` – finds the open task for a key and closes it inside a session.
  - `clearMatching` – finds open system tasks by filter, closes each, and audits each close.
  - `auditCleared` – writes the audit line for a system close.
  - `guarded` – logs a handler failure and rethrows so the outbox redelivers.
  - `userWork` – builds the staff user page path with `fillPath` and `STAFF_PAGES.user`.

## Relationships
- **`../repository`** (`taskRepository`): all persistence – `findOpenByKey`, `findOpenSystem`, `insertSystem`, `touchOpen`, `sawEvent`, `moveFrom`, `appendNote`.
- **`../domain`** (`clear`, `openKeyOf`, `exportFailedOpening`, `SystemOpening`): lifecycle transition, dedup key, and the opening built from an export-failed event.
- **`../events`**: `TASK_OPENED` and `taskFactOf` build the outbox event announced when a task is opened.
- **`@kernel/outbox`** (`announceInTransaction`): commits the task and its outbox row together.
- **`@kernel/events`**: `DomainEventMap` and `DomainEventMeta` types for the handler payloads and delivery facts.
- **`@kernel/permissions`** (`systemCallerContext('Task')`): the caller context for audit records.
- **`@infrastructure/observability/audit`** (`recordAudit`) and **`../audit`** (`tasksAuditActions`): audit lines.
- **`@infrastructure/persistence/mongo-errors`** (`isDuplicateKey`): detects a lost open race.
- **`@infrastructure/http/frontend-link`** (`fillPath`) and **`../staff-pages`**: staff page links.
- **`@infrastructure/adapters/logger`**: logs handler failures.
- **`../model`**: `TaskDocument` type.
- **`../module`**: subscribes the `systemTasks` handlers.

## Notes
- Audit lines are written after the transaction commits, so a rolled-back task is never audited.
- The duplicate-key catch wraps the whole transaction, so a lost race also rolls back its outbox row, then falls through to a touch.
- With `replaceOpen`, the redelivery check runs first, so a redelivered event cannot close the task its first delivery opened.
- With `replaceOpen` and an unchanged message, the existing task is only touched, so staff keep it and its assignee.
- Closes are conditional on the status as read, so a staff close at the same moment wins and the system close steps aside.
- `guarded` rethrows after logging because a missed open would be a lost task.
- Only `meta.eventId` being falsy skips the redelivery check.
