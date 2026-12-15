---
source: src/modules/tasks/openapi.yaml
source_sha256: c06f6e718ce24591a5e15664c04476bd803dbe5ed8215ee9b3bff1812e82c7ac
context_sha256: 9d6be43e56b7c74752d63a3ffe7ae5895450ccf6df7f9309d82039c243665f61
generated_at: 2026-12-14T14:24:10.775043+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `tasks` module (version `0.1.0`). It declares the module's HTTP operations, error codes, tag, and its contribution to the account data export. Tasks are "situations someone must take and close": messages visitors send to the team, and work the system opens for staff.

## Key elements
- **`tags`**: a single `Tasks` tag (`x-family: Core`).
- **`x-error-codes`**: module-level codes with their HTTP status:
  - 409: `TASK_ALREADY_RESOLVED`, `TASK_ALREADY_SPAM`, `TASK_ALREADY_OPEN`, `TASK_SUPERSEDED` (`details.taskId` names the newer task), `TASK_NOT_OPEN`, `TASK_ALREADY_ASSIGNED`, `TASK_NOT_ASSIGNED`.
  - 422: `TASK_ASSIGNEE_INVALID` (the person does not exist, or lacks the permission set that works the task plus `update:Task`).
- **`x-personal-data`**: adds two required array sections to `AccountExportResponse` (from `POST /account/export`). `tasks` uses `ExportTask` and holds contact messages the person owns, with staff notes stripped of their author. `systemTasks` uses `ExportSystemTask` and holds tasks the system opened about the person. Both are always present, and empty when there are none.
- **`POST /tasks`** (`createContactTask`): submit a contact request.
  - Open to anyone; a valid bearer token records the sender as `subjectId`.
  - A token naming no live session is refused with 401.
  - Returns a bodiless `202`, so a spam catch looks the same as a stored message.
  - Takes the antibot and idempotency headers, and is rate-limited (429).
  - Extra errors: `ANTIBOT_VERIFICATION_FAILED` (403), `IDEMPOTENCY_IN_FLIGHT` (409), `IDEMPOTENCY_KEY_MISMATCH` (422).
- **`GET /tasks`** (`listTasks`): requires `read:Task` via bearer or API key.
  - Returns the tasks the caller may work: all visitor messages, plus system tasks in the caller's route set.
  - Query filters: paging, `sort`, text, `email`, `status`, `category`, `source`, `kind`, `assignee` (`me`, `none`, or a user id), `overdue`.
  - Marked `x-cache: private-no-cache`.
- **`POST /tasks/search`** (`searchTasks`): the body-based equivalent of `listTasks` (`x-alias-of: listTasks`), taking `SearchTasksRequest`.
- **`GET /tasks/summary`** (`getTaskSummary`): counts for the staff badge (open, own, overdue, unassigned), scoped to the caller's jurisdiction and never cached.
- **`GET /tasks/{id}`** (`getTask`): one task with its notes, assignee and earlier related tasks.
  - Staff reads are audited.
  - An unknown, malformed or out-of-jurisdiction id returns 404.
- **Schemas referenced**: `CreateContactTaskRequest`, `SearchTasksRequest`, `TasksResponse`, `TaskSummary`, `TaskSort`, `TaskStatus`, `TaskCategory`, `TaskSource`, `TaskKind`, `TaskAssigneeFilter`, `ExportTask`, `ExportSystemTask`, all under `#/components/schemas`.

## Relationships
- `src/modules/tasks/module.yaml` is the module's sibling descriptor. This file is its API contract. Nothing in the visible content shows how the two reference each other.
- Shared parameters, responses and the `Email` schema (paging, text, id path, antibot and idempotency headers, and the standard error responses) are `$ref`'d from a shared root contract outside this file's graph neighbors.
- The bundler merges `x-personal-data` into `AccountExportResponse`.

## Notes
- `GET /tasks` is query-only on purpose. A GET body has no defined semantics and browsers reject it. `setCache` keys on the declared query parameters, so a body-borne filter would let different filters share one cache entry. `POST /tasks/search` exists for the DTO form.
- `POST /tasks` declares `security: [{}, bearerAuth]`, so the token is optional. A comment says a rate limiter (`contactLimiters`) sits in front of this route.
- Removing the module removes its export sections.
