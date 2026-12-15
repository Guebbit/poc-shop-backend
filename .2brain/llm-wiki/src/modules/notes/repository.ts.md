---
source: src/modules/notes/repository.ts
source_sha256: 6f07b4f2841fd7dfafc683aaf988083026cd253cf3896c2d51babb2adf4611f8
context_sha256: 484d463976fc0806a8c2680d3af62efbca19a57f7ea4490c31ed17f9310d71a3
generated_at: 2026-12-14T13:01:44.647529+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/repository.ts

## Purpose
The notes module's only access point to the notes collection. It builds the standard CRUD and search repository from the shared factory, then adds the operations only notes need: scoped lookup, bulk erasure, conditional status moves, translatable-column access, image writeback, and sitemap queries. Nothing outside the module imports it. The services are the door.

## Key elements
- **`noteRepository`**: the sole export. Its type is written out explicitly because Mongoose's generics are too large for TypeScript to infer at an export boundary (TS7056). It spreads `createRepository<NoteDocument, StoredNote>(noteModel, …)` and then adds the members below.
  - Factory options: `transform: applyNoteTransform`, and a `searchable` config with these parts:
    - id search on `_id`;
    - text search on `title` and `body`;
    - sorting by `createdAt`, `title` and `status`.
  - `status` is deliberately not a free search filter. It is a closed enum, so the service passes it as a scope.
- **`findScoped(id, scope)`**: finds one note by id with the authorization scope merged into the same query. This avoids checking visibility after the read, which could leak information. It is `async` because `toObjectId` throws on a malformed id.
- **`deleteAllOf(userId, session)`**: inside the caller's transaction, reads all of a user's notes (only `imageUrl`), then runs `deleteMany`. It returns `ids` of the deleted notes, so the caller can remove their translated titles, and `imageUrls` of the covers that existed, to be removed after the transaction commits.
- **`moveFrom(id, before, fields, session?)`**: a status change through `updateStatusIfIn` (imported as `conditionalStatus`). It only matches while the note still has the status the caller read. It returns the saved note, or `null` if a peer changed the status first. This guards against two concurrent requests both announcing a publish. An optional session lets it share a transaction with the outbox row.
- **`translatable`**: `translatableColumnsOf(noteModel)`.
- **`writebackImage`**: `imageWritebackFor(noteModel)`, the image pipeline's writeback. The source comment says it matches on the pending key, so a stale or repeated job changes nothing.
- **`countPublished()`**: counts notes with `NoteStatus.published`. A sitemap sizes its files from this.
- **`publishedPage(skip, limit)`**: one page of published notes as `{ id, updatedAt }`, sorted by `_id` for a stable order.

## Relationships
- **`src/modules/notes/model.ts`**: provides `noteModel`, `applyNoteTransform` and the `NoteDocument` type that every query here runs against.
- **`src/modules/notes/presenter.ts`**: provides the `StoredNote` type used as the factory's stored shape.
- **`src/infrastructure/persistence/create-repository.ts`**: provides `createRepository`, `toObjectId` and the `Repository` type.
- **`src/infrastructure/persistence/conditional-status.ts`**: provides the conditional status update behind `moveFrom`.
- **`src/infrastructure/persistence/image-writeback.ts`** and **`src/infrastructure/adapters/image.worker.ts`**: provide `imageWritebackFor` and the `ImageWriteback` type behind `writebackImage`.
- **`src/infrastructure/persistence/translatable-columns.ts`**: provides `translatableColumnsOf` and the `TranslatableColumns` type behind `translatable`.
- **Notes services** (`src/modules/notes/services/crud.ts`, `transition.ts`, `cover.ts`, `personal-data.ts`) and **`src/modules/notes/sitemap.ts`**: the module code that goes through this repository. By the file's own doc comments:
  - `deleteAllOf` serves the hard delete.
  - `moveFrom` serves publish transitions.
  - `countPublished` and `publishedPage` serve the sitemap.
  - The module header says the service is the door.
- **`docs/understand/defences/business-logic.md`**: a documentation neighbor in the dependency graph.

## Notes
- `deleteAllOf` must run every write inside the supplied `session`. The caller removes the cover images only after commit, and the translated titles by the returned ids.
- `moveFrom` returning `null` means a concurrent change won. Callers should treat it as "someone else already moved it", not as an error.
