---
source: src/modules/notes/controllers/post-note.ts
source_sha256: 1b76f8937f3fd985cd0fa0e89adf7e67d600721e7c8fb98478f67a8b30a36ff1
context_sha256: ae0b97a2fe67f4376dc89e38daa3b4b4444216591baaa1f8c6fc6ee00307932d
generated_at: 2026-12-14T12:58:40.044166+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/post-note.ts

## Purpose
Express controller for `POST /notes`. It validates the request body, asks the note service to create a draft owned by the caller, and replies `201 Created` with a `Location` header. It is the "create controller" instance of the standard request-flow pattern (see `docs/understand/request-flow.md#what-each-layer-does`).

## Key elements
- `createTrimmedBody`: the generated `CreateNoteBody` schema extended so `title` and `body` are trimmed first (via `trimmedInto`). A whitespace-only value therefore fails with the same field-level 422 as an empty one. It is not exported.
- `postNote`: the exported handler, wrapped in `namedHandler('postNote', ...)`. Its steps are:
  1. It calls `parseBody` on `readInput(request, { surface: 'create' })`. If the result is `undefined`, parsing failed, so it returns without doing more. `parseBody` is passed `response`.
  2. It calls `noteService.create(body, callerContextOf(request))`.
  3. If `refused(response, result)` is true, it stops there.
  4. Otherwise it sets `location = /notes/${result.data.id}`. It calls `answerAsResource` with the new note and that location, then `createdResponse`, with the same arguments.
  5. `.catch(catchAs(response, 'postNote'))` handles any rejection.

## Relationships
- `src/infrastructure/http/controller.ts`: provides `namedHandler`, `parseBody`, `refused` and `catchAs`, which handle naming, validation, service refusals and error handling.
- `src/infrastructure/http/request.ts`: provides `readInput` and `callerContextOf`, which supply the input for validation and the caller context for the service.
- `src/infrastructure/http/response.ts`: provides `createdResponse`, which sends the 201 and the `Location`.
- `src/infrastructure/http/preconditions.ts`: provides `answerAsResource`, which sets the new note's real tag and the resource it belongs to.
- `src/infrastructure/http/schemas.ts`: provides `trimmedInto`, used to trim the schema fields.
- `src/modules/notes/services/index.ts`: provides `noteService`, whose `create` does the actual work.
- `src/modules/notes/routes.ts`: the route file for the notes module. It presumably mounts `postNote` at `POST /notes`.

## Notes
- The controller holds no business logic. It only validates, delegates and shapes the HTTP response.
- Parse failures and service refusals are answered inside `parseBody` and `refused`, which receive `response`. The handler only checks their return values and exits early.
- `answerAsResource` runs before `createdResponse`.
