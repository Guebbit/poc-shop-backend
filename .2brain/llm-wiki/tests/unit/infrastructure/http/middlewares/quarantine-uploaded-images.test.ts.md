---
source: tests/unit/infrastructure/http/middlewares/quarantine-uploaded-images.test.ts
generated_at: 2026-12-15T06:43:41.075581+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/quarantine-uploaded-images.test.ts

## Purpose
Unit tests for the `quarantineUploadedImages` middleware. This middleware sits between multer writing a staged file and the API having an image. It quarantines the upload. When the queue state is not `ready`, it also digests the image inline. The tests cover each failure mode. The image store, filesystem, queue and digest pipeline are all mocked, so the tests check only how the middleware handles them.

## Key elements
- **Module mocks**: `@infrastructure/adapters/image-store` (`quarantine`, `removeQuarantined`, `remove`), `.../filesystem` (`deleteFile`, `moveFile`), `.../queue` (`queueState`, `publishToQueue`) and `.../image.worker` (`digestQuarantinedImage`). They are retrieved with `jest.requireMock`.
- **`uploaded(path)`**: builds a stub `Express.Multer.File` using `asStub`.
- **`fakeResponse(statusCode)`**: an `EventEmitter` with a `statusCode`. Tests emit `close` on it to simulate Node's response closing.
- **`run(request, response)`**: calls the middleware and resolves with whatever it passed to `next`. On success nothing is passed, so the promise resolves with no value. On failure it resolves with the error.
- **Describe blocks**:
  - *Broker ready* (`queueState` = `ready`):
    - A single upload is quarantined and its key is recorded in `request.quarantinedImageKeys`. No digest runs.
    - A request with no file passes straight through.
    - If the store rejects, the request fails with that error and the staged file is deleted with `deleteFile`.
    - `next()` is still reached when the cleanup `deleteFile` also rejects.
  - *No broker ready* (`disabled`, `unavailable` or `connecting`):
    - The digest runs inline with `digestQuarantinedImage(key, stem)`.
    - `request.storedImageUrls` and `request.storedThumbnailUrls` are set, and `quarantinedImageKeys` is left unset.
    - Only the final extension is stripped, so a key with dots in its stem, such as `a.b.png`, gives the stem `a.b`.
    - If the digest rejects, the request fails and `removeQuarantined` is called.
  - *Unclaimed upload at close*: the response `close` hook cleans up an upload that no write claimed.
    - On status 400, 422 or 500 it calls `removeQuarantined`.
    - For an inline-digested upload it calls `remove` with the promoted URL.
    - It keeps the upload when the status is a success (201) or when `request.uploadClaimed` is true.

## Relationships
- Tests `quarantineUploadedImages` from `src/infrastructure/http/middlewares/upload.ts`. The file also relies on the request properties that middleware sets: `quarantinedImageKeys`, `storedImageUrls`, `storedThumbnailUrls` and `uploadClaimed`.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to build the typed multer file stub.

## Notes
- The inline digest is passed the key's stem rather than the whole key. Passing the whole key would double the extension, because the promote step appends the digested mime's extension. One test is a regression test for this.
- The `unavailable` and `connecting` states deliberately take the same inline-digest path as `disabled`. The comments say a pending key in those states would answer before the file exists.
- `deleteFile` is mocked to resolve `true` by default. The cleanup-failure test overrides it once with `mockRejectedValueOnce`.
- The close-hook tests clear `imageStore.remove` and `removeQuarantined` in `beforeEach`. Some tests clear them again after `run` so that only the effect of `close` is asserted.
