---
source: src/infrastructure/http/uploads.ts
source_sha256: f40a384f642493758c9899b0683254319d1951a78658851b08bd12d62171bb24
context_sha256: 847e3d0ffc5ee25b30409cd723d44bfecd3450a6f33994bf18a41fc4c0e3797f
generated_at: 2026-12-14T11:06:20.034343+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/uploads.ts

## Purpose
Read-side helpers for file uploads. After the upload middleware (`src/infrastructure/http/middlewares/upload.ts`) has processed a multipart request, this module normalizes what was left on the request into the image fields a write controller persists. It also provides the undo for that upload and the "claim" that keeps the upload from being cleaned up after a successful write.

## Key elements
- `getFormFiles(request)`: returns `[request.file.path]` or `undefined`. It only handles multer's `single()` mode; `request.files` is never read.
- `RequestImage` (interface): the shape a controller gets back.
  - `imageUrl`: `string | null | undefined`.
  - `thumbnailUrl`: the thumbnail url to persist with `imageUrl`.
  - `pendingImageKey`: the quarantine key, set only while a broker digest is pending.
  - `deleteUpload()`: removes whatever this request's upload left behind. Never rejects.
- `readUploadedImage(request)`: builds a `RequestImage`, checking three cases in order.
  1. **Promoted upload.** If `request.storedImageUrls[0]` exists (digested inline), it returns that url and `storedThumbnailUrls[0]`. `deleteUpload` removes it through the image store.
  2. **Quarantined upload.** If `request.quarantinedImageKeys[0]` exists, it returns the `NODE_PENDING_IMAGE_URL` and `NODE_PENDING_THUMBNAIL_URL` placeholders plus the key. `deleteUpload` removes the quarantined file through the image store.
  3. **No upload.** `imageUrl` is `null` only if the body's `imageUrl` is literally `null` (remove), otherwise `undefined` (no change). `deleteUpload` resolves `false`.
- `claimUpload(request)`: sets `request.uploadClaimed = true`.
- `ImageChanges` (type): `RequestImage` without `deleteUpload`.
- `writeWithUploadedImage(request, changedImageUrl, write)`: calls `write` with the image fields. If the result has `success: true`, it claims the upload. It returns the write's result.

## Relationships
- `src/infrastructure/http/middlewares/upload.ts`: the write side. It populates `storedImageUrls`, `storedThumbnailUrls`, `quarantinedImageKeys` and `file`, and reads `uploadClaimed` in its close hook (`releaseUnclaimedUpload`).
- `src/infrastructure/adapters/image-store.ts`: its `imageStore` provides the `remove` and `removeQuarantined` operations behind `deleteUpload`.
- `src/infrastructure/http/config.ts`: `uploadConfig()` supplies the pending image and thumbnail placeholder urls.
- `src/infrastructure/http/request.ts`: `bodyRecordOf` safely reads the body, which may be unset.
- Controllers that accept images: `src/modules/account/controllers/update-account.ts`, `src/modules/notes/controllers/put-note-cover.ts`, `src/modules/products/controllers/post-product.ts`, `src/modules/products/controllers/update-product.ts`, `src/modules/users/controllers/post-user.ts`, `src/modules/users/controllers/update-user.ts`. They consume these helpers, and `src/modules/notes/services/cover.ts` is also related through the dependency graph.
- `tests/unit/infrastructure/http/uploads.test.ts`: unit tests for this module.

## Notes
- An upload takes priority over a body `imageUrl: null`. In `writeWithUploadedImage`, `changedImageUrl` is used only when no file was uploaded.
- A url string in the body is never trusted or passed on. This stops a client from naming a path that would let one record delete another's file.
- Stored urls are read back from what the middleware recorded, not derived from multer's path. The store constructs them, so no filesystem separator ends up in a persisted value, and the same code works for local paths and CDN urls.
- Only the first element of each stored array is used, because these endpoints accept a single image.
- `pendingImageKey` is set only in the quarantine case. It lets the later digest job's conditional writeback find the record.
- A request that is never claimed and ends in an error has its upload deleted by the middleware's close hook. A refused or thrown write is therefore cleaned up automatically.
- Keeping `readUploadedImage` as the shared helper means the "no parsed body" guard (express 5 leaves `request.body` unset) covers every image-accepting controller.
