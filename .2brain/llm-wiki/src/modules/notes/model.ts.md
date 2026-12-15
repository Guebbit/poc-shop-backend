---
source: src/modules/notes/model.ts
source_sha256: 963ba5b402efd411781b5e6e79456edfd01e7199d4d4abf2dca8ee5145a58b36
context_sha256: 829d6193336f4edeb1eab59e351bb6ca6d53f03add35f32f9702c250bd5f6594
generated_at: 2026-12-14T13:00:03.937193+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/model.ts

## Purpose
Defines the Mongoose schema, model and TypeScript document type for a note (owner, status, optional cover images) in a single `Note` collection. It also provides the serialization transform shared by the repository and presenter, and the validation rules for the one translatable field.

## Key elements
- `NoteDocument`: the document interface. It extends `Note` from `@types`, with `id`, `userId` and the date fields omitted and redefined. `userId` is an `ObjectId`, and `publishedAt`, `createdAt` and `updatedAt` are native `Date`s. It adds `pendingImageKey`, a document-only field holding the quarantine key of an upload that is still waiting for its job.
- `NoteModel`: the `Model<NoteDocument>` type.
- `noteSchema`: the schema, with timestamps enabled.
  - Required fields are `userId`, `title` and `body`.
  - `status` is an enum of `NoteStatus` and defaults to `NoteStatus.draft`.
  - Optional fields are `publishedAt`, `imageUrl`, `thumbnailUrl` and `pendingImageKey`.
  - `title` is the default-language title. Other languages live in translation rows.
- `revisionPlugin`: applied to the schema. It provides the edit counter behind the resource's `ETag` and `If-Match` handling.
- Index: `{ userId: 1, createdAt: -1 }`, for the list screen (one owner's notes, newest first).
- `applyNoteTransform`: built with `applySerialization`. It maps `_id` to `id`, drops `__v`, omits `pendingImageKey`, and turns `userId` into a string. It is exported so lean query results, which bypass `toJSON`, can use the same logic.
- `noteModel`: the compiled model, registered as `'Note'`.
- `noteTranslationFieldRules`: a strict zod object, `{ title?: trimmedNoteTitle }`. It is meant for the `translatables` registry's `fieldRules`. The title is not nullable, so a translated title can't be cleared through the translator.

## Relationships
- `@infrastructure/persistence/revision-plugin` supplies `revisionPlugin`.
- `@infrastructure/persistence/serialize` supplies `applySerialization`.
- `./title-rule` supplies `trimmedNoteTitle`, which is used in the translation rules.
- `@types` (`src/types/index.ts`) supplies `NoteStatus` and the `Note` type.
- `./repository` uses `applyNoteTransform` for lean results, according to the code comments. The repository and presenter are described as sharing the transform.

## Notes
- Mongoose holds dates as native `Date`s, and the JSON response turns them back into ISO strings.
- `pendingImageKey` is internal bookkeeping for the image digest pipeline. It is stripped from serialized output through the `omit` option.
