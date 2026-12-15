---
source: src/types/server-image.ts
source_sha256: 962aa56472bdc7383cdabf8cb3167cfce7b8660b4940899c7051c4c13430e65c
context_sha256: 5fe78b49c92d957287ece3c78ec926b830723fe2f5b1a932bb08553d93576b8a
generated_at: 2026-12-14T15:15:38.469949+00:00
model: claude-code:claude-sonnet-5-5
---

# src/types/server-image.ts

## Purpose
Defines the types for the image portion of a write request as the server decides it, never as a client's body states it. Only the upload pipeline may set the image path, thumbnail path, and pending-image key, so this file lets request types swap out their client-supplied image fields for the server-decided ones.

## Key elements
- `ServerImageFields` (interface): the three image fields that change together and are set only by the upload pipeline.
  - `imageUrl?: string | null`: the path the pipeline produced; `null` removes the image; absent leaves it unchanged.
  - `thumbnailUrl?: string`: the thumbnail's path. It is `readOnly` on the contract, so only the server sets it.
  - `pendingImageKey?: string`: set alongside a new pending-image placeholder (see `readUploadedImage`).
- `WithServerImage<TRequest>` (type): `Omit<TRequest, keyof ServerImageFields> & ServerImageFields`. It takes a request type and replaces its image fields with the server-decided ones.

## Relationships
The provided content contains no imports. The neighbor files are related only through the dependency graph, and none of their code is visible here. The doc comments say that `readUploadedImage` supplies the validated path as a string. The comments don't say which neighbor files use these types.

## Notes
- On the wire, `imageUrl` is only `null` (remove) or absent. A string path reaches these types only after validation, from `readUploadedImage`.
- The three fields are meant to change together, never independently.
- This file has only types, so it has no runtime behavior.
