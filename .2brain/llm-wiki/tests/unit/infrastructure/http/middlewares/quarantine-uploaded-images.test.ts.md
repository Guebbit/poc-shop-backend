---
source: tests/unit/infrastructure/http/middlewares/quarantine-uploaded-images.test.ts
generated_at: 2026-12-14T16:22:11.094097+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/quarantine-uploaded-images.test.ts

## Purpose
Unit tests for the `quarantineUploadedImages` middleware in `upload.ts`. The middleware sits between multer writing a staged file and the API having an image. It turns the staged upload into a quarantined one. Whenever the queue isn't `ready` (no broker, unreachable, or still connecting), it also digests the image inline. The tests assert each failure mode. The image store, filesystem, queue and digest worker are all mocked, because the subject is the middleware's handling of them, not where bytes land or how they are re-encoded.

## Key elements
- **Module mocks** — `@infrastructure/adapters/image-store` (`quarantine`, `removeQuarantined`, `remove`), `.../filesystem` (`deleteFile`, `moveFile`), `.../queue` (`queueState`, `publishToQueue`) and `.../image.worker` (`digestQuarantinedImage`). The tests retrieve them with `jest.requireMock`.
- **`uploaded(path)`** — builds a stub multer file object using `asStub`.
- **`fakeResponse(statusCode)`** — an `EventEmitter` with a `statusCode`, so tests can `emit('close')` the way Node's response does.
- **`run(request, response?)`** — calls the middleware and resolves with whatever it passed to `next` (asserted with `toBeUndefined` on success, or the error itself on failure).
- **`broker ready` suite** (`queueState` returns `'ready'`)
  - A single upload is committed through `imageStore.quarantine`, its key goes into `request.quarantinedImageKeys`, and no digest runs.
  - A request with no file passes straight through.
  - A rejected quarantine fails the request (the error reaches `next`) and deletes the staged file via `deleteFile`.
  - `next()` is still reached when that cleanup itself rejects.
- **`no broker ready` suite** (`'disabled'`, plus `'unavailable'` and `'connecting'` via `it.each`)
  - The digest runs inline with `digestQuarantinedImage(key, stem)`. The request gets `storedImageUrls` and `storedThumbnailUrls`, and `quarantinedImageKeys` stays undefined.
  - Only the final extension is stripped for the stem, so a key with dots in its stem (such as `a.b.png`) gives `a.b`.
  - If the digest rejects, the request fails and `imageStore.removeQuarantined` is called.
- **`unclaimed upload at close` suite** — covers the close hook.
  - Closing with 400, 422 or 500 deletes a pending upload via `removeQuarantined`.
  - An inline-digested upload is deleted via `imageStore.remove` with its promoted image URL.
  - A 201 response keeps the upload.
  - A request with `uploadClaimed = true` keeps it even on a 500.

## Relationships
- Imports `quarantineUploadedImages` from `src/infrastructure/http/middlewares/upload.ts`, the unit under test.
- Imports `asStub` from `tests/support/stub.ts` (aliased `@tests/stub`) to build the typed partial multer file stubs.

## Notes
- The inline-digest owner argument is the key's stem, not the full key. The comments say `image-store.ts#promote` appends the digested mime's own extension, so passing the whole key would double it (`<hex>.png-<hash>.png`). The multi-dot test is regression coverage for this.
- A broker that is configured but unreachable or connecting is treated like no broker. A pending key would answer the request before the file exists.
- Cleanup of the staged file after a failed commit has no `.catch()` of its own. The test guards that the middleware's outer chain still calls `next()`, so the request does not hang.
- `fakeResponse` extends `EventEmitter` on purpose, with an eslint disable for `unicorn/prefer-event-target`, because Node's `ServerResponse` is EventEmitter-based.
