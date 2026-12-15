---
source: src/modules/notes/controllers/delete-note.ts
source_sha256: 9ab0364ad369b390990e4fc898d53966c848436ca6c453acd9d24de2ef325e9d
context_sha256: fb38a3976491cc8a89102a67f8cc8571b85b164241b1f23e9ef5e4a51a9e3e29
generated_at: 2026-12-14T12:58:01.304001+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/delete-note.ts

## Purpose
Express controller for `DELETE /notes/:id`. It permanently removes a note. The file is hand-written rather than built from the shared delete factory. That factory serves the soft/hard delete triplet, and the notes module has no soft-delete tier.

## Key elements
- **`deleteNote(request, response)`** is the only export. It does the following:
  1. Validates the `:id` param with `requireId`, using the `notes.not-found` key. If the id is invalid, the response has already been sent, so it returns a resolved promise.
  2. Calls `noteService.removeById(id, callerContextOf(request))` inside `withIfMatch`, which applies the `If-Match` precondition.
  3. If `refused(response, result)` reports a refusal, it stops. Otherwise it sends `noContentResponse` (204).
  4. Routes any rejection through `catchAs(response, 'deleteNote')`.

## Relationships
- **`@infrastructure/http/ids`**: `requireId` parses and validates the id and answers 404 on failure.
- **`@infrastructure/http/preconditions`**: `withIfMatch` fences the delete with the request's `If-Match` header. A stale tag gives 412, because the resource is `x-versioned`.
- **`@infrastructure/http/request`**: `callerContextOf` builds the caller context passed to the service.
- **`@infrastructure/http/response`**: `noContentResponse` sends the success response.
- **`@infrastructure/http/controller`**: `refused` writes a response for a refused service result. `catchAs` handles thrown errors.
- **`../services`** (`noteService`): `removeById` performs the deletion and authorization.
- **`src/modules/notes/routes.ts`**: this is the route file that wires `deleteNote` to `DELETE /notes/:id`. The delete handler itself does not reference it.

## Notes
- A malformed id, an unknown id, and a note the caller may not delete all answer 404.
- The controller returns a Promise in every path, including the early return.
