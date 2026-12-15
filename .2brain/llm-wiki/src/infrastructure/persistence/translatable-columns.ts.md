---
source: src/infrastructure/persistence/translatable-columns.ts
source_sha256: 5ee86ca6ec4c27d17ce82f8056d2433199edcd5e43306df7d6077e785c97158e
context_sha256: bacb196933d3de551260e86f90f12ac73e54ade5ba12446dab20887a504ca64c
generated_at: 2026-12-14T11:13:50.626523+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/translatable-columns.ts

## Purpose
Builds, from a Mongoose model, the three operations a translation port needs from an owning module: check that an entity exists (and read its edit counter), read its default-language text, and stamp it as edited. A module such as `notes` gets these from its own model instead of writing them out. It follows the same pattern as `reencryptOf(model)` (in the security module's `reencrypt`): a function of the model.

## Key elements
- **`TranslatableColumns`** (interface): the shape the translation port (`TranslatableTarget`) asks for.
  - `revisionOf(entityId)`: returns the document's edit counter (`0` if it has never been edited), or `undefined` if no document has that id. It ignores scope.
  - `sourceOf(entityId, fields, session?)`: returns `{ field: string }` for the named columns, or `undefined` if the document is missing. A column with no string value is left out of the result, never set to `''`, so the same text always digests the same. A `session` makes the read join the caller's transaction.
  - `markEdited(entityId, session?)`: bumps `updatedAt` so the document's version (the ETag) moves even if no column changed. It resolves to a boolean saying whether the row is there; `false` means the owner is gone, so nothing may be written for it. It throws `PreconditionFailedError` if the `If-Match` precondition no longer matches.
- **`translatableColumnsOf(model)`**: the factory that returns a `TranslatableColumns` for a given `Model<TDocument>`.

## Relationships
- `create-repository.ts`: supplies `toObjectId`, which converts every entity id to an `ObjectId`.
- `revision-plugin.ts`: supplies `EDIT_REVISION`, the counter field that `revisionOf` projects and that `markEdited` fences on. The plugin sees the `updatedAt` `$set` written by `markEdited` and adds the `$inc` of the counter.
- `versioning.ts`: supplies `preconditionFilter`, which builds the `If-Match` fence, and `PreconditionFailedError`, which is thrown when the fence matches nothing.
- `src/modules/notes/repository.ts` and `src/modules/products/repository.ts`: these are listed as graph neighbors. The file's header says `notes` uses it to get these operations from its own model. The file contains nothing that shows how `products` uses it.

## Notes
- `revisionOf` and `sourceOf` are `async` partly because `toObjectId` throws on a malformed id. That makes the throw a rejected promise rather than a synchronous exception.
- `sourceOf` builds its projection from the field names at runtime, because a generic `TDocument` cannot express them statically.
- `markEdited` uses `updateOne` with `timestamps: false` and writes `updatedAt` by hand, because Mongoose adds no `$set` to an empty update.
- `PreconditionFailedError` is thrown only when nothing matched and the fence is non-empty, meaning an `If-Match` named this row. With no precondition, a missing row makes `markEdited` return `false` instead.
