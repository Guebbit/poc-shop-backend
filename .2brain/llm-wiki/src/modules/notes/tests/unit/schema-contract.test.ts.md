---
source: src/modules/notes/tests/unit/schema-contract.test.ts
source_sha256: 968ea9d16c323f25acc92e15771727142db0fd91b02ebd30dc8b37207c3d5782
context_sha256: 12b766b32d40171bd586fddb9be55ead52e3aecb15d28349b7fffbe74194d159
generated_at: 2026-12-14T13:07:08.638523+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/unit/schema-contract.test.ts

## Purpose
Unit test that pins down the contract of the note Mongoose schema (`noteSchema`): which fields are required, how `status` is constrained and defaulted, that `publishedAt` has no default, which compound index exists, and that timestamps are enabled. It inspects the schema definition only, with no database involved.

## Key elements
- **`describe('noteSchema')`** with five tests:
  - **Required paths:** exactly `body`, `title` and `userId` are required, and nothing else.
  - **Status:** the enum equals `Object.values(NoteStatus)`, and the default is `NoteStatus.draft`.
  - **`publishedAt`:** has no default, so a draft is never marked as already published. It stays absent until the first publish stamps it.
  - **Index:** the schema index specs contain `userId_1_createdAt_-1: userId+1, createdAt-1`. This is the index for one owner's notes, newest first.
  - **Timestamps:** `timestamps` is `true` in the schema options, because the owner's list is ordered by them.

## Relationships
- **`src/modules/notes/model.ts`**: supplies `noteSchema`, the object under test.
- **`src/types/index.ts`**: supplies the `NoteStatus` enum, imported as `@types`. It is the source of truth for the allowed status values and the `draft` default.
- **`tests/support/schema.ts`**: supplies the introspection helpers `requiredPaths`, `enumOf`, `defaultOf`, `indexSpecs` and `optionsOf`, imported as `@tests/schema`. The test uses them to read the schema.

## Notes
- The enum assertion compares against `Object.values(NoteStatus)`, so it follows the enum automatically. Adding a status value does not break the test, but removing or reordering one can.
- The index assertion matches a formatted string produced by `indexSpecs`, so it depends on that helper's output format.
- The required-paths check uses `toEqual` on an array in alphabetical order (`body`, `title`, `userId`). Adding any new required field fails the test.
