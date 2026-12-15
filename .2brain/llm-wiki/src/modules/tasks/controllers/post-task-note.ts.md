---
source: src/modules/tasks/controllers/post-task-note.ts
source_sha256: e0bea1ed7163340eb62a1f609c2901ce9a70400120ac49e503cf9820f91b4366
context_sha256: 7a5129e41ff2c036cb848ed409ba29dc0180e570132bd1ae79480c09717ad2a3
generated_at: 2026-12-14T14:22:02.872689+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/controllers/post-task-note.ts

## Purpose
Express controller for `POST /tasks/:id/notes`, which lets staff append a note to a task. Notes are append-only. The controller validates the task id and the request body, delegates to the task service, and returns the updated task.

## Key elements
- `createTrimmedNoteBody` (module-private): `CreateTaskNoteBody` (imported from `@api/schemas.zod`) with its `body` field wrapped in `trimmedInto(...)`. The note text is trimmed before validation, so a whitespace-only note fails as a field-level 422, the same as an empty one.
- `postTaskNote` (exported): the request handler.
  1. `requireId` validates the `:id` param. If it is invalid, the not-found message is `generic.error-item-gone`.
  2. `parseBody` validates `request.body` against the trimmed schema.
  3. `taskService.addNote(id, body.body, callerContextOf(request))` adds the note.
  4. If `refused(response, result)` is true, it returns without further action. Otherwise it sends `successResponse<Task>(response, result.data, 200)`.
  5. Unexpected errors go to `catchAs(response, 'postTaskNote')`.

## Relationships
- `src/infrastructure/http/controller.ts` provides `parseBody`, `refused` and `catchAs`, which handle validation failures, service refusals and error responses.
- `src/infrastructure/http/ids.ts` provides `requireId` for the `:id` param.
- `src/infrastructure/http/request.ts` provides `callerContextOf`, which builds the caller context passed to the service.
- `src/infrastructure/http/response.ts` provides `successResponse`.
- `src/infrastructure/http/schemas.ts` provides `trimmedInto`, used to build the trimmed body schema.
- `src/modules/tasks/services/index.ts` provides `taskService`, whose `addNote` does the actual work.
- `src/types/index.ts` provides the `Task` and `CreateTaskNoteRequest` types.
- `src/modules/tasks/routes.ts` is the neighbor that wires this handler to the route.

## Notes
- The handler always returns a Promise. Early exits after a failed id or body check return `Promise.resolve()`. The response has already been written by the helper at that point.
- On success it responds with status 200 and the full `Task`, not a 201 or just the note.
- The route is documented as staff-only, but no role check appears in this file. Any authorization must happen elsewhere, such as in routing or the service via the caller context.
- Further notes documentation is referenced at `docs/modules/tasks.md#notes`.
