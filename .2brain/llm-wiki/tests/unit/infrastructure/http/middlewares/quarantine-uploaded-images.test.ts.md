---
source: tests/unit/infrastructure/http/middlewares/quarantine-uploaded-images.test.ts
source_sha256: 9383c2976afd9614b959c6686473895bcd1aec4f2418dff860909a9ea629c904
context_sha256: 28f2968787412ca56bdb4b9a9f463497d240e617762b3f8657cfc7a5dd922db8
generated_at: 2026-12-19T12:45:18.485315+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/quarantine-uploaded-images.test.ts

## Purpose
Unit tests for the `quarantineUploadedImages` Express middleware. The middleware sits between multer writing a staged file and the API holding an image. It moves the staged upload into quarantine and records its key on the request. Whenever the queue state isn't `ready`, it also digests the image inline. The tests cover each failure mode. The image store, filesystem, queue and digest worker are all mocked, because the tests check how the middleware handles them, not where bytes land or how images are re-encoded.

## Key elements
- **Module mocks** — `@infrastructure/adapters/image-store` (`quarantine`, `removeQuarantined`, `remove`), `.../filesystem` (`deleteFile`, `moveFile`), `.../queue` (`queueState`, `publishToQueue`) and `.../image.worker` (`digestQuarantinedImage`). Handles to them are fetched with `jest.requireMock`.
- **`uploaded(path)`** — builds a stub `Express.Multer.File` using `asStub`.
- **`fakeResponse(statusCode)`** — an `EventEmitter` with a `statusCode`, standing in for Node's response. Tests emit `close` on it to trigger the close hook.
- **`run(request, response?)`** — calls the middleware and resolves with whatever it passed to `next`. On success that is nothing (the tests assert `toBeUndefined`). On failure it is the error.
- **Test groups:**
  - **Broker ready**
    - A single upload is quarantined and its key lands in `request.quarantinedImageKeys`, with no digest.
    - A request with no file passes straight through.
    - A rejected quarantine fails the request and deletes the staged file via `deleteFile`.
    - `next()` is still reached when that cleanup also rejects.
  - **No broker ready** (`disabled`, `unavailable`, `connecting`)
    - The image is digested inline, and `storedImageUrls` and `storedThumbnailUrls` are set. `quarantinedImageKeys` stays unset.
    - `digestQuarantinedImage` is called with the quarantine key and its stem (a key with a `.png` extension gives the stem without it).
    - Only the final extension is stripped, so a key with dots in its stem keeps them.
    - A rejected digest fails the request and calls `removeQuarantined`.
  - **Unclaimed upload at close**
    - When the response closes with 400, 422 or 500, a pending upload is removed with `removeQuarantined`.
    - When the response closes with 409, an inline-digested upload is removed with `remove` using its promoted URL.
    - A 201 response keeps the upload.
    - A request with `uploadClaimed = true` keeps its upload even when the response closes with an error.

## Relationships
- Imports `quarantineUploadedImages` from `src/infrastructure/http/middlewares/upload.ts`, the unit under test.
- Imports `asStub` from `tests/support/stub.ts` (via the `@tests/stub` alias) to build the typed multer file stubs.
- The tests exercise the request fields the middleware sets (`quarantinedImageKeys`, `storedImageUrls`, `storedThumbnailUrls`) and reads (`uploadClaimed`).

## Notes
- Inline digestion passes the key's stem as the owner. `image-store.ts#promote` appends the digested mime's extension, so passing the whole key would double it. One test is regression coverage for this.
- Rejecting on a failed quarantine is intentional. Continuing without an image would silently create a product with no picture.
- A broker that is configured but unreachable or still connecting is treated like no broker. A pending key there would answer before the file exists, which risks a later write deleting the image.
- The close hook is what lets controllers refuse a request without cleaning up the upload themselves. Setting `uploadClaimed` opts out of the cleanup.
- `queueState` is set in each `beforeEach`, except in the close-hook group, where each test sets it. In the close-hook group, `imageStore.remove` and `removeQuarantined` are cleared in `beforeEach`, and the tests that assert absence clear `removeQuarantined` again after `run`.
