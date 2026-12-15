---
source: src/modules/tasks/services/read.ts
source_sha256: e1a67101ea72f200cda1bbc88ae49c72fd885ce1c355cb6c5a65cba63b297e53
context_sha256: 7ac87b2e28a13f30f9e046ee72b32e3c4b6b9a87b072d0b6956e9d799111a5ff
generated_at: 2026-12-14T14:26:21.092193+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/read.ts

## Purpose
Implements the staff-facing read operations for tasks: a paginated search and a single-task read. Both are bounded by the caller's jurisdiction, so a caller only ever sees tasks inside their own scope.

## Key elements
- `search(filters, context)`: Builds a scope from the filters and the caller's jurisdiction, runs `taskRepository.search`, then resolves assignee names and returns `{ items, meta }`. Items are list items (message preview, no notes) produced with `presentTaskListItem(withView(...))`.
- `getById(id, context)`: Finds a task by id and returns `generateSuccess(presentTask(...))`. It returns a 404 reject if the task is missing or outside the caller's jurisdiction. The success payload includes notes, the assignee's name and `earlierTasks`.
- `scopeOf(filters, context, now)` (private): Turns the closed-enum and relation filters into a Mongo-style scope. The clauses are:
  - `jurisdictionScope(caller)`, always applied.
  - `overdue`: status in `OPEN_STATUSES` and `dueAt < now`.
  - `assignee`: `none` matches tasks with no `assigneeId`. `me` resolves to the caller's id. Any other value is treated as an id.
  - Direct matches on `status`, `category`, `source` and `kind`.
- `earlierThan(task, context)` (private): Finds up to 20 tasks with the same `link.type` and `link.id`, created at or before this one and excluding it. They are sorted newest first, limited to the caller's jurisdiction, and mapped to `{ id, kind, status, createdAt }`.
- `TaskFilters` (type): `SearchTasksRequest` without `page`/`pageSize`, with those two re-added as `string | number`.

## Relationships
- `../repository` (`taskRepository`): `search`, `findById` and `findAll` do the data access.
- `../access`: `jurisdictionScope` and `inJurisdiction` enforce the caller's bounds.
- `../presenter`: `presentTask`, `presentTaskListItem` and `withView` shape the output.
- `../views`: `assigneeNamesOf` and `viewerOf` supply the assignee names and the per-caller viewer.
- `../domain`: provides `OPEN_STATUSES` for the overdue filter.
- `../model`: provides the `TaskDocument` type.
- `@infrastructure/http/response`: `generateSuccess` and `generateReject`, plus the `ResponseSuccess` and `ResponseReject` types.
- `@infrastructure/i18n`: `t(...)` supplies the localized message for the 404 reject.
- `@infrastructure/persistence/create-repository`: `isObjectIdString` and `toObjectId` convert assignee ids.
- `@infrastructure/persistence/search`: the `PaginatedMeta` type.
- `@types`: `CallerContext`, `SearchTasksRequest`, `Task` and `TaskListItem`.

## Notes
- A task outside the jurisdiction returns 404, not 403, so it does not reveal that it exists.
- `assignee=me` for a caller with no account (for example an API key), or an assignee value that is not a valid ObjectId, matches nothing. The scope becomes `_id: { $in: [] }`.
- `search` passes `page` and `pageSize` through as possibly strings. Per the doc comment, `normalizePagination` coerces and bounds them.
- `earlierThan` runs only when the task has a `link`, and falls back to `new Date(0)` if a row has no `createdAt`.
