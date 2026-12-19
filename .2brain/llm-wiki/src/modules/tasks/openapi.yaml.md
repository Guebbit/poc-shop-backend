---
source: src/modules/tasks/openapi.yaml
source_sha256: c06f6e718ce24591a5e15664c04476bd803dbe5ed8215ee9b3bff1812e82c7ac
context_sha256: 57b247c86e9289bc6e8d9fe45d1d339f21410e8fb6b2920ed724d1a4852e5b0d
generated_at: 2026-12-19T12:15:24.892493+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `tasks` module. Tasks are situations someone must take and close: visitor contact messages and tasks the system opens for staff. The file declares the module's tag, error codes, account-export sections and HTTP paths. Shared parameters, responses and schemas are referenced from the root contract.

## Key elements
- **`info`**: title "tasks — module contract", version `0.1.0`.
- **`tags`**: a single `Tasks` tag (`x-family: Core`).
- **`x-error-codes`**: the codes this module answers.
  - 409: `TASK_ALREADY_RESOLVED`, `TASK_ALREADY_SPAM`, `TASK_ALREADY_OPEN`, `TASK_SUPERSEDED` (`details.taskId` names the newer task), `TASK_NOT_OPEN`, `TASK_ALREADY_ASSIGNED`, `TASK_NOT_ASSIGNED`.
  - 422: `TASK_ASSIGNEE_INVALID`. The person must exist and hold both the permission set that works the task and `update:Task`.
- **`x-personal-data`**: adds two required array sections to `AccountExportResponse` for `POST /account/export`.
  - `tasks` uses `ExportTask`. It holds the person's contact messages, with staff notes included but their authors removed.
  - `systemTasks` uses `ExportSystemTask`. It holds the tasks the system opened about the person.
  - Both are always present and empty when there is nothing.
  - Removing the module removes the sections.
- **Paths visible in this excerpt**:
  - `POST /tasks` (`createContactTask`):
    - Open to anyone, with security `{}` or `bearerAuth`.
    - Returns a bodiless `202`.
    - A valid bearer token records `subjectId` on the task.
    - A bearer token that names no live session gets `401`.
    - Takes antibot and idempotency headers.
    - Can return 401, 403, 409, 422 and 429.
  - `GET /tasks` (`listTasks`):
    - Needs `read:Task` through bearer or API key.
    - Uses `x-cache: private-no-cache`.
    - Supports paging, `sort` (`TaskSort`), text, `email`, `status`, `category`, `source`, `kind`, `assignee` (`me`, `none` or a user id) and `overdue`.
    - Returns `TasksResponse`.
  - `POST /tasks/search` (`searchTasks`): the JSON-body form of `listTasks`, marked `x-alias-of: listTasks`. It takes `SearchTasksRequest` and returns `TasksResponse`.
  - `GET /tasks/summary` (`getTaskSummary`): counts for the staff badge (open, own, overdue, unassigned), returned as `TaskSummary`. It is never cached.
  - `GET /tasks/{id}` (`getTask`): returns one task with its notes, assignee and earlier tasks about the same record. Reading a visitor task is audited. An unknown, malformed or out-of-jurisdiction id returns 404.
- **Local schemas referenced**: `CreateContactTaskRequest`, `TaskSort`, `TaskStatus`, `TaskCategory`, `TaskSource`, `TaskKind`, `TaskAssigneeFilter`, `TasksResponse`, `SearchTasksRequest`, `TaskSummary`, `ExportTask`, `ExportSystemTask`.

## Relationships
- `shared/contracts/openapi.root.yaml`: supplies the referenced parameters (`PageParam`, `PageSizeParam`, `TextParam`, `IdPathParam`, `AntibotChallengeTokenHeader`, `IdempotencyKeyHeader`), the `Email` schema and the standard responses (`Unauthorized`, `Forbidden`, `Conflict`, `ValidationError`, `TooManyRequests`). The bundler also adds this module's `x-personal-data` sections to `AccountExportResponse`.
- `src/modules/tasks/module.yaml`, `authorization.yaml`, `asyncapi.domain-events.yaml` and `frontend-links.yaml`: sibling contract files for the same module. This excerpt shows no direct references to them.
- `src/modules/shop-tasks/*`, `stock-alerts`, `wishlist`, `users` and `zammad` `openapi` files: neighboring module contracts. This excerpt shows no direct references to them. The description of system tasks (a refund owed, an account under review, a failed export) suggests other modules open them, but the visible content doesn't say which.

## Notes
- `POST /tasks` returns `202` with no body on purpose. A spam catch must look identical to a stored message.
- `GET /tasks` is query-only. A body on a GET has no defined semantics and browsers can't send one. It would also be invisible to the `setCache` key, which is built from the declared query parameters. `POST /tasks/search` is the body-based alternative.
- `listTasks` shows every visitor message, but system tasks only where the caller holds the matching route set. An administrator holds them all.
- A comment on the `POST /tasks` route notes that `contactLimiters` sits in front of it (see `routes.ts`), which explains the `429`.
- Idempotency conflicts map to `409` (in flight) and `422` (same key, different body).
