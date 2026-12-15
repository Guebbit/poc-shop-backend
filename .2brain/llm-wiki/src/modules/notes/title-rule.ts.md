---
source: src/modules/notes/title-rule.ts
source_sha256: 4faf3eca930abad56f3d420a7c0b8dc83634ad515e42646b5f8e52217260561d
context_sha256: 1452e5e1f24058130539e1a5341dc06efcab4c162e3b4ef13f2ac76e440554b8
generated_at: 2026-12-14T13:07:13.940013+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/title-rule.ts

## Purpose
Defines the note title validation rule in one place, so every entry point that accepts a title applies the same constraint. Per its doc comment, the two entry points are the owner's own door and the generic translator's door. The rule takes the contract's bounds for `PATCH` and trims the value first. A whitespace-only title such as `"   "` fails as a field-level 422 and never reaches the column as a blank value.

## Key elements
- `trimmedNoteTitle` is the only export. It is built by passing `UpdateNoteByIdBody.shape.title.unwrap()` to `trimmedInto`. `UpdateNoteByIdBody` comes from the generated `@api/schemas.zod`. `.unwrap()` strips the optional wrapper from the `PATCH` body's title field. The rule is therefore the contract's own bounds for a present title, with trimming applied before those bounds are checked.

## Relationships
- `src/infrastructure/http/schemas.ts` provides `trimmedInto`. This file uses it to wrap the contract's title schema with trimming.
- `src/modules/notes/controllers/update-note.ts` and `src/modules/notes/model.ts` are graph neighbors. The "two doors" the doc comment describes are presumably these two consumers, but the file does not name them. Check those files to confirm how each uses `trimmedNoteTitle`.

## Notes
- The bounds are not defined here. They come from the `@api/schemas.zod` contract, so a change to the contract's title constraints changes this rule automatically.
- The title is trimmed before the bounds apply, so length limits are checked against the trimmed value.
