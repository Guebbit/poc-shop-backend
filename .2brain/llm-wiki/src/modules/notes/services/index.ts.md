---
source: src/modules/notes/services/index.ts
source_sha256: d3ea0671779556e3a8925dc6f730c92c53becdee1022345b79137ca8f576087c
context_sha256: acc5e4eeba35d7290c30563ea85d383f0934c5b7dd3eb9a79fb310d3880b02e7
generated_at: 2026-12-14T13:03:26.392418+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/services/index.ts

## Purpose
The notes module's service-layer entry point. It gathers the operations that live in separate files (CRUD, cover, status transitions) into one `noteService` object. Controllers and the module barrel use that object as the single way into the service layer.

## Key elements
- `noteService`: the only export. It is a plain object that exposes every service operation as a property:
  - From `./crud`: `create`, `getById`, `search`, `updateById`, `removeById`.
  - From `./cover`: `setCover`.
  - From `./transition`: `publishById`, `archiveById`, `unarchiveById`.

## Relationships
- **`src/modules/notes/services/crud.ts`, `src/modules/notes/services/cover.ts`, `src/modules/notes/services/transition.ts`**: These files define the functions. This file imports them and attaches them to `noteService`.
- **Controllers** (`src/modules/notes/controllers/delete-note.ts`, `get-note.ts`, `get-notes.ts`, `post-note.ts`, `post-note-event.ts`, `put-note-cover.ts`, `update-note.ts`): These call the service through `noteService`.
- **`src/modules/notes/index.ts`**: The module barrel publishes `noteService`.
- **Integration tests** (`src/modules/notes/tests/integration/service.test.ts`, `capabilities.test.ts`): These sit in the same module's tests. The file content doesn't show how they use the service.

## Notes
- The file's doc comment says each operation appears once, on the object, and is not exported by name. Callers should go through `noteService` and not import the bare functions.
- To add an operation, implement it in the matching file (or a new one) and add it to the `noteService` object.
- The doc comment points to `docs/understand/layers.md#example-from-this-repo` for the layering rationale.
