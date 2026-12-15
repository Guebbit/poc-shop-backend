---
source: src/modules/tasks/controllers/get-tasks.ts
source_sha256: 2ccc898843a7d5b7d9342721cc3ad55934cbc13d2b557cb024b3df7b831a3ef3
context_sha256: 964b3b45d8c58bd1d0c9cc058c1f8dda558e5b1be74f6a2120ffad6f69e90d50
generated_at: 2026-12-14T14:21:51.279778+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/controllers/get-tasks.ts

## Purpose
Controller for `GET /tasks` and `POST /tasks/search`, which serve the staff task queue in a query-string form and a DTO-body form. It is built on the shared search-controller factory and returns tasks within the caller's jurisdiction. Responses are never Redis-cached, because each answer is specific to one person's jurisdiction rather than shared site-wide.

## Key elements
- `searchTasksQuerySchema` (module-private): extends the orval-generated `SearchTasksBody` with `page` (`pageSchema`), `pageSize` (`pageSizeSchema`) and `overdue` (`optionalBooleanSchema`). These three are coerced from strings because the GET form sends them as query text rather than JSON types.
- `getTasks` (exported): the controller, created with `createSearchController` using `entity: 'tasks'`, the schema above, and a `runSearch` callback. `runSearch` calls `taskService.search(parsed, callerContextOf(request))` and returns a `Promise<TasksResponse>`.

## Relationships
- `src/infrastructure/surfaces/create-search-controller.ts`: supplies the `createSearchController` factory that `getTasks` is built from.
- `src/infrastructure/http/schemas.ts`: provides `pageSchema`, `pageSizeSchema` and `optionalBooleanSchema` for the coerced fields.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`, which derives the caller context from the request and is passed to the service.
- `src/modules/tasks/services/index.ts`: provides `taskService`, whose `search` method runs the query.
- `src/types/index.ts`: provides the `TasksResponse` type (imported as `@types`).
- `src/modules/tasks/routes.ts`: the routes module that wires this controller to the endpoints. Nothing in this file shows the exact wiring.

## Notes
- The file's docs reference `docs/modules/tasks.md#jurisdiction` for how jurisdiction scoping works.
- `SearchTasksBody` is imported from `@api/schemas.zod`, which is generated, so the base body shape lives there rather than in this file.
