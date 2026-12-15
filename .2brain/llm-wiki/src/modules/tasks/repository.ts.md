---
source: src/modules/tasks/repository.ts
source_sha256: 85d099ba6efee5b1f87599af5b6c3f4e670410e23d990412793f7d51f49993bb
context_sha256: bce6b77a7e80fc6e04a5964357d01004d7c1e632e1777a9681d6ffec13aab9a6
generated_at: 2026-12-14T14:24:58.481375+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/repository.ts

## Purpose
Data-access layer for tasks. It builds the standard CRUD repository from the shared factory and adds the conditional status moves used by the task workflow, the claim operations used by the overdue and due-soon sweeps, the writes for system-generated tasks, and the bulk deletes and detaches used by personal-data erasure. Each move is a single `findOneAndUpdate` filtered on the status the caller read, so two concurrent clicks cannot both win.

## Key elements
- `base`: `createRepository<TaskDocument, StoredTask>(taskModel, …)`. It uses `applyTaskTransform` and defines the search spec:
  - `id` maps to `_id`.
  - `email` is a regex field.
  - `name`, `email`, `subject` and `message` are text fields.
  - The sortable fields are `createdAt`, `dueAt`, `status` and `email`.
  - `status`, `category`, `kind` and `source` are deliberately left out of the filter spec. The service maps raw strings onto those enums and passes the result down as a scope.
- `TaskRepository`: the interface that extends `Repository` with the methods below.
- `NewSystemTask`: the input shape for `insertSystem`. It carries kind, route set, link, `openKey`, subject, message, `dueAt`, `now`, and optional `work`, `subjectId`, `noDueSoon` and `eventId`.
- `taskRepository`: the exported object, which spreads `base` and adds:
  - `moveFrom(id, from, patch, session?)`: applies a transition patch (`$set` plus an optional `$unset`) only if the task is still in `from`. It returns `null` if the task moved first.
  - `assign`: moves a `new` task to `in_progress` and sets the assignee through `conditionalStatus`. If that doesn't match, it falls back to setting the assignee on a task already `in_progress`. It returns `null` if the task is not open.
  - `unassign`: sets an `in_progress` task that has an assignee back to `new`, then unsets `assigneeId`. This is two separate writes.
  - `appendNote`: `$push`es a note onto `notes`.
  - `claimOverdue` and `claimDueSoon`: each atomically claims one open task, oldest deadline first, by stamping `overdueNotifiedAt` or `dueSoonNotifiedAt`.
    - `claimOverdue` selects open tasks with `dueAt < now` and no `overdueNotifiedAt`.
    - `claimDueSoon` selects tasks due within `DUE_SOON_MS` that have no `noDueSoon` flag and whose total lifespan (`dueAt - createdAt`, via `$expr`) is longer than `DUE_SOON_MS`. It skips contact tasks unless the category is privacy.
  - `sawEvent`: checks whether `eventIds` already contains an event id, which detects redelivery.
  - `insertSystem`: creates a task with `source: system` through `base.create`.
  - `touchOpen`: bumps `lastSeenAt` and `seenCount` on the task with a given `openKey`. It keeps the last `REMEMBERED_EVENTS` (20) event ids with `$push`/`$slice`, and skips the update if the event was already recorded. It returns whether anything changed.
  - `findOpenSystem` and `findOpenByKey`: read open system tasks by filter, and the open task holding a dedup key.
  - `deleteOwned`, `deleteSystemAbout`, `detachSubject` and `forgetStaff`: erasure writes. They are declared in the interface and run inside the erasure transaction's session. Their implementations are not shown in the visible part of the file.
- `LINKS_THAT_GO_WITH_THE_PERSON`: constant listing the link types (`user`, `export`) whose tasks go with the person.

## Relationships
- `@infrastructure/persistence/create-repository` supplies `createRepository`, `toObjectId` and the `Repository` type.
- `@infrastructure/persistence/conditional-status` supplies `updateStatusIfIn`, which `assign` uses.
- `./model` supplies `taskModel`, `applyTaskTransform` and the `TaskDocument` and `TaskNoteDocument` types.
- `./presenter` supplies the `StoredTask` type.
- `./domain` supplies `DUE_SOON_MS`, `OPEN_STATUSES`, `OwnTasksFilter` and `TaskPatch`. The patches come from the lifecycle logic and the filters from the ownership logic.
- The task services (`workflow`, `read`, `remove`, `system`, `overdue`, `contact`, `personal-data`) are the neighbors that sit alongside this file in the module. Their names suggest they call the repository, but the visible code does not show how.
- `src/modules/tasks/tests/factories.ts` is a related test helper.

## Notes
- `null` from a conditional method means the precondition failed, not an error: either the task moved first, or there was nothing left to claim.
- `insertSystem` relies on a unique constraint on the open dedup key. It rejects with a duplicate-key error when that key is already open.
- `unassign` is not a single atomic operation. It takes no session and runs two writes.
- Claim ordering is per task only. Delivery order across tasks is not promised.
