---
source: src/modules/notes/controllers/post-note-event.ts
source_sha256: a524265e4b7e9a6da85592b8ca4c306ec142216efdee5155206281c45cdc5f8d
context_sha256: dff2b8d3b833b133322ffa431221530fba5cf296736c5d152b86470cfa2f0bf5
generated_at: 2026-12-14T12:58:26.469474+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/post-note-event.ts

## Purpose
Defines the three lifecycle "action door" controllers for notes: `POST /notes/:id/publish`, `/archive` and `/unarchive`. The controllers do no business logic. They validate the id, call the matching service function and send the response. The rules themselves live in the note service. The three doors differ only in which service function they call, so one factory builds them all.

## Key elements
- `EventDoor` (type): a service function `(id, context: CallerContext)` with the same return type as `noteService.publishById`.
- `eventHandler(operation, door)` (internal factory): returns a handler wrapped in `namedHandler(operation, ...)`, so each door keeps its own name for logs and metrics. The handler:
  1. Reads the id with `requireId`, using the `notes.not-found` code. If there is no valid id, it stops, because `requireId` has already handled the response.
  2. Calls `door(id, callerContextOf(request))`.
  3. If `refused(response, result)` handles the result, it returns. Otherwise it calls `answerAsResource(response, result.data, '/notes/${id}')` and then `successResponse(response, result.data, 200)`.
  4. Passes any rejection to `catchAs(response, operation)`.
- `postNotePublish`: calls `noteService.publishById`. It publishes a draft the caller may edit.
- `postNoteArchive`: calls `noteService.archiveById`. It archives a draft or published note the caller may edit.
- `postNoteUnarchive`: calls `noteService.unarchiveById`. It returns an archived note the caller may edit to draft.

## Relationships
- `src/modules/notes/services/index.ts`: supplies `noteService`, whose `publishById`, `archiveById` and `unarchiveById` do the work.
- `src/infrastructure/http/controller.ts`: supplies `namedHandler`, `catchAs` and `refused`.
- `src/infrastructure/http/ids.ts`: supplies `requireId`.
- `src/infrastructure/http/request.ts`: supplies `callerContextOf`, which builds the caller context from the request.
- `src/infrastructure/http/preconditions.ts`: supplies `answerAsResource`, which sets the note's tag and resource location on the response.
- `src/infrastructure/http/response.ts`: supplies `successResponse`.
- `src/types/index.ts` (the `@types` alias; `src/types/auth-context.ts` is a related neighbor): supplies the `CallerContext` type.
- `src/modules/notes/routes.ts`: binds these three exports to their routes.

## Notes
- On success the response status is always 200, with the service result's `data` as the body.
- The module header says to delete the file if the module has no action doors. It points to `docs/understand/request-flow.md#what-each-layer-does`.
