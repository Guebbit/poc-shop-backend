---
source: src/modules/notes/repository.ts
source_sha256: 6f07b4f2841fd7dfafc683aaf988083026cd253cf3896c2d51babb2adf4611f8
context_sha256: 4e823de27c7c010e6c16fb747d9f53613ce2086a23f0831bf0846dacadf516f3
generated_at: 2026-12-19T11:36:46.835943+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/repository.ts

## Purpose
The notes module's single data-access layer. It builds the shared CRUD and search repository for the note Mongoose model with `createRepository`, then adds the operations only notes need: scoped lookup, per-user erasure, a conditional status move, translation and image writebacks, and sitemap queries. Nothing outside the module imports it directly. The services are the only callers.

## Key elements
- **`noteRepository`** is the only export. Its type is written out explicitly, because TypeScript can't serialize the inferred Mongoose generics at an export boundary (TS7056). It is `Repository<NoteDocument, StoredNote>` plus the extras below.
- **Base repository** comes from `createRepository(noteModel, { transform: applyNoteTransform, searchable })`. Search accepts `id` (mapped to `_id`), text search on `title` and `body`, and sorting by `createdAt`, `title` and `status`. `status` is deliberately not a free filter. The service passes it as a scope.
- **`findScoped(id, scope)`** finds one note by id with the authorization scope merged into the same query. Visibility is never checked after the read. It is `async` because `toObjectId` throws on a malformed id.
- **`deleteAllOf(userId, session)`** reads the user's notes (only `imageUrl`), then `deleteMany`s them, all inside the caller's transaction session. It returns `ids` of the deleted notes and `imageUrls` of the cover images. The caller uses `ids` to remove the translated titles. It removes the images after the commit.
- **`moveFrom(id, before, fields, session?)`** is a compare-and-set status change built on `updateStatusIfIn`. It writes `status` and `publishedAt` only if the note still has the `before` status. It returns the saved note, or `null` if a peer moved it first. An optional session lets it share a transaction with the outbox row on publish.
- **`translatable`** comes from `translatableColumnsOf(noteModel)`.
- **`writebackImage`** comes from `imageWritebackFor(noteModel)`. It is the image pipeline's writeback and matches on the pending key, so a stale or repeated job changes nothing.
- **`countPublished()`** counts notes whose status is `published`, so a sitemap can size its files.
- **`publishedPage(skip, limit)`** returns one page of published notes as `{ id, updatedAt }`, sorted by `_id` ascending.

## Relationships
- **`model.ts`** supplies `noteModel`, `applyNoteTransform` and `NoteDocument`. **`presenter.ts`** supplies the `StoredNote` type.
- **`create-repository.ts`** supplies `createRepository`, `toObjectId` and the `Repository` type. **`conditional-status.ts`**, **`image-writeback.ts`** and **`translatable-columns.ts`** supply the helpers behind `moveFrom`, `writebackImage` and `translatable`.
- **`image.worker.ts`** supplies the `ImageWriteback` type.
- The module's services (`src/modules/notes/services/crud.ts`, `cover.ts`, `personal-data.ts`, `transition.ts`) and `sitemap.ts` are the neighbors that use these operations. `module.ts`, `src/modules/notes/tests/factories.ts` and `scenarios/notes.ts` are also related through the graph.

## Notes
- Every write in `deleteAllOf` must use the passed `session`.
- `deleteAllOf` does not delete the translated titles or the image files. It returns the ids and URLs so the caller can do that.
- In the source, the doc comment about the image writeback sits above `translatable`, not above `writebackImage`, so the two comments look swapped.
- `publishedPage` returns only the `updatedAt` field, plus `_id`, which MongoDB includes by default.
