---
source: src/infrastructure/persistence/image-writeback.ts
source_sha256: 7baefd96b3c0a9e123dd1786591da0b723de74172a13bbc987aad07346aec4ff
context_sha256: 5ce38b085d7801155757b627e0fc4659206be3e2543b18c83e7784d411f079e6
generated_at: 2026-12-14T11:11:43.756837+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/image-writeback.ts

## Purpose
Provides the writeback step of the image digest pipeline, shared by every collection that stores a picture. The pipeline (`image.worker.ts`) sits below the modules and cannot import a model, so each module passes it a writeback function built over its own model, e.g. `writebackImage: imageWritebackFor(userModel)`.

## Key elements
- `imageWritebackFor(model)`: takes a Mongoose `Model<TDocument>` and returns an `ImageWriteback`, a function `(documentId, key, urls) => Promise<boolean>`. The model's documents are expected to carry `pendingImageKey`, `imageUrl` and `thumbnailUrl`.
  - Runs `updateOne` filtered on `_id` and `pendingImageKey: key`. On a match it sets `imageUrl` and `thumbnailUrl` from `urls` and unsets `pendingImageKey`.
  - Passes `timestamps: false`, so the update does not touch the document's timestamps.
  - Returns `true` if the update matched a document.
  - On a miss, it checks whether a document with that `_id` already has `imageUrl` equal to `urls.imageUrl`. It returns `true` if so and `false` otherwise.

## Relationships
- `src/infrastructure/adapters/image.worker.ts`: defines the `ImageWriteback` type this file implements. The worker calls the function it is given.
- `src/infrastructure/persistence/create-repository.ts`: supplies `toObjectId`, which converts the string `documentId` to an ObjectId.
- `src/modules/users/repository.ts`, `src/modules/products/repository.ts`, `src/modules/notes/repository.ts`: the modules that hand the worker a writeback built over their own model.

## Notes
- The filter on `pendingImageKey` means a stale or duplicate job delivery cannot overwrite a later upload. A hard-deleted document shows up as a miss rather than a write to nothing.
- The fallback `exists` check on `imageUrl` treats a duplicate run of the same job as "held". The twin job already wrote these urls, so a `false` here would make the caller delete the live files.
- The boolean means "these urls are held by the document", not "this call performed the write".
- See `docs/understand/image-processing.md#why-the-writeback-is-conditional` for the rationale.
