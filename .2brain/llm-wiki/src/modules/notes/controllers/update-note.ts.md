---
source: src/modules/notes/controllers/update-note.ts
source_sha256: f68d6811d58a3c50a75eda9161f82a2af7006b12dbbc0095e4ca78ee65cfc2b7
context_sha256: 91da7b8e923162351976ba0641aa6e0072ac306f099de0f75578f0e52c02f490
generated_at: 2026-12-14T12:59:06.748620+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/controllers/update-note.ts

## Purpose
Defines the HTTP controllers for `PUT /notes/:id` (replace) and `PATCH /notes/:id` (merge). Both are built by the shared update factory. The factory owns the id check, `If-Match` handling and the `ETag`. This file supplies only the notes-specific parts: two body schemas and the service call.

## Key elements
- `replaceTrimmedBody`: `ReplaceNoteByIdBody` with `title` and `body` wrapped in `trimmedInto`. A whitespace-only value such as `"   "` fails as a field-level 422 instead of being stored as a blank column.
- `updateTrimmedBody`: `UpdateNoteByIdBody` with the same trimming, and both fields optional. `title` uses `trimmedNoteTitle`. `body` unwraps the generated schema's optional and re-wraps it with `trimmedInto(...).optional()`. An omitted field stays omitted.
- `replaceNote` and `updateNote`: the exported handler pair, destructured from `createUpdateController`'s `replace` and `update` results.
- Controller configuration:
  - `versioned: true`
  - `entity: 'note'`
  - `notFoundKey: 'notes.not-found'`
  - `replaceSchema` and `patchSchema` set to the two trimmed schemas
  - `update` calls `noteService.updateById(id, changes, callerContextOf(request))`
  - `present` returns the note unchanged

## Relationships
- `src/infrastructure/surfaces/create-update-controller.ts`: the factory that produces both handlers. It handles the shared request pipeline.
- `src/infrastructure/http/schemas.ts`: provides `trimmedInto`, which trims string fields.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`, which turns the request into the caller context passed to the service.
- `src/modules/notes/title-rule.ts`: provides `trimmedNoteTitle`, the title rule used for PATCH.
- `src/modules/notes/services/index.ts`: provides `noteService`, whose `updateById` does the actual update.
- `src/modules/notes/routes.ts`: the neighboring routes file in the notes module. It presumably registers `replaceNote` and `updateNote`, but this file doesn't show that.

## Notes
- The contract schemas `ReplaceNoteByIdBody` and `UpdateNoteByIdBody` come from the generated `@api/schemas.zod` module and are extended here.
- `present` is an identity function because the service already returns the contract's response shape.
- PUT trims `title` with the generic `trimmedInto`. PATCH uses the notes-specific `trimmedNoteTitle`.
- See `docs/understand/write-methods.md#put-—-replace` for the write-method conventions.
