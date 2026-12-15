---
source: tests/unit/infrastructure/http/uploads.test.ts
source_sha256: 44abab4b1506deec16561c66faacbb76b6fb2614e1590648839046d7ccb107a1
context_sha256: c3aeed9b44bc82869d9148381b66fc80395a147258faa1ad6cd44fda81f6660e
generated_at: 2026-12-14T16:25:56.531724+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/uploads.test.ts

## Purpose
Unit tests for the upload helpers in `src/infrastructure/http/uploads.ts`: `getFormFiles`, `readUploadedImage`, and `writeWithUploadedImage`. They check that controllers get a uniform view of an upload, that filesystem paths never leak into `imageUrl`, and that failed writes undo the right upload through the right image-store door.

## Key elements
- **`getFormFiles` tests**: a single `request.file` is wrapped in an array of its path. With no upload the result is `undefined`.
- **`readUploadedImage` (stored urls)**:
  - It returns the first of `storedImageUrls` as `imageUrl`, and absolute CDN urls pass through unchanged.
  - Extra urls beyond the first are ignored.
  - With no upload, `imageUrl` is `undefined`.
  - A staged `request.file` path is never used as a fallback.
- **`readUploadedImage` (pending and promoted paths)**:
  - A pending upload (`quarantinedImageKeys`) returns the configured placeholder image and thumbnail urls plus `pendingImageKey`. Its `deleteUpload()` calls `imageStore.removeQuarantined(key)` only.
  - A promoted upload (`storedImageUrls` and `storedThumbnailUrls`) returns the stored urls and no pending key. Its `deleteUpload()` calls `imageStore.remove(url)` only.
  - A body string `imageUrl` is dropped, and its `deleteUpload()` resolves `false` and touches no store door.
  - A body `null` is kept, meaning the caller is removing the image.
  - An upload beats both a body string and a body `null`, and the undo targets the upload, never the body value.
  - A missing `body` does not throw.
- **`writeWithUploadedImage` tests**:
  - A successful write sets `request.uploadClaimed = true` and the result passes through. The write callback receives the upload's `imageUrl` and `pendingImageKey`.
  - A refused result (`success: false`) is returned as the same object and the upload stays unclaimed.
  - A thrown error is rethrown as the identical error and the upload stays unclaimed.
  - When nothing was uploaded, the PUT fill `null` is passed as `imageUrl`.
  - A promoted or pending upload (`it.each`) beats the PUT fill `null`.
- **Local helpers**: `uploaded(path)` builds a multer file stub. `requestWith(parts)` builds a `Request` stub with `body: {}` by default. `withUpload(parts)` adds `storedThumbnailUrls: undefined`. `promoted()` builds a request with a promoted upload and `uploadClaimed: false`. `store` is `jest.mocked(imageStore)`.

## Relationships
- **`src/infrastructure/http/uploads.ts`**: the module under test.
- **`src/infrastructure/adapters/image-store.ts`**: `imageStore` is mocked in this file, exposing only `remove` and `removeQuarantined`. Tests assert which method the undo calls and never touch a disk.
- **`src/infrastructure/http/config.ts`**: `uploadConfig()` supplies `NODE_PENDING_IMAGE_URL` and `NODE_PENDING_THUMBNAIL_URL`, which the pending-upload expectations compare against.
- **`tests/support/stub.ts`**: `asStub` builds the partial `Request` and multer file objects.

## Notes
- The test names and comments stress the security point: a staged temp path or a body-supplied `imageUrl` string must never reach the persisted `imageUrl`, and a body-supplied url must never be deleted.
- `beforeEach` mocks `remove` and `removeQuarantined` to resolve `true` only in the pending/promoted `describe` block.
- `writeWithUploadedImage` only marks the upload claimed on success. The tests here cover the unclaimed state but not the cleanup itself, which a close hook is said to handle.
