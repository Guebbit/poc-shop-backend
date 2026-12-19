---
source: tests/unit/infrastructure/http/middlewares/quarantine-uploaded-images.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:43:41.075581+00:00
=======
source_sha256: 9383c2976afd9614b959c6686473895bcd1aec4f2418dff860909a9ea629c904
context_sha256: 28f2968787412ca56bdb4b9a9f463497d240e617762b3f8657cfc7a5dd922db8
generated_at: 2026-12-19T06:36:00.396224+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/quarantine-uploaded-images.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Unit tests for the `quarantineUploadedImages` Express middleware. This middleware sits between multer writing a staged file and the API having an image. It moves the staged upload into quarantine. When the queue isn't `ready`, it also digests the image inline. The tests cover each failure mode. The image store, filesystem, queue and digest pipeline are all mocked, because the middleware's handling of them is what is under test, not where bytes land or how images are re-encoded.

## Key elements
- **Module mocks**: `image-store` (`quarantine`, `removeQuarantined`, `remove`), `filesystem` (`deleteFile`, `moveFile`), `queue` (`queueState`, `publishToQueue`) and `image.worker` (`digestQuarantinedImage`). Each is retrieved with `jest.requireMock` so tests can set return values and assert on calls.
- **`uploaded(path)`**: builds a stub `Express.Multer.File` using `asStub`.
- **`fakeResponse(statusCode)`**: an `EventEmitter` with a `statusCode`, standing in for Node's response so tests can emit `close`.
- **`run(request, response)`**: calls the middleware and resolves with whatever it passes to `next`. That is nothing on success, or the error on failure.
- **Describe blocks**:
  - *broker ready*:
    - A single upload is quarantined, and its key goes into `request.quarantinedImageKeys` with no inline digest.
    - A request with no file passes straight through.
    - A rejected quarantine fails the request and deletes the staged file.
    - `next()` is still reached when that cleanup also rejects.
  - *no broker ready*:
    - The queue states `disabled`, `unavailable` and `connecting` all digest inline.
    - The digest is called with the key and its stem (a key ending in `.png` gets the name without `.png` as its stem).
    - The results land in `storedImageUrls` and `storedThumbnailUrls`, and `quarantinedImageKeys` stays unset.
    - Only the final extension is stripped, so a key with dots in its stem keeps them.
    - A rejected digest removes the quarantined file and fails the request.
  - *unclaimed upload at close*:
    - Emitting `close` with a 400, 422 or 500 status removes a pending upload via `removeQuarantined`.
    - A 409 close removes an inline-digested upload via `remove` with its promoted URL.
    - A 201 close keeps the upload.
    - A claimed upload (`request.uploadClaimed = true`) is kept even on a 500.

## Relationships
- Tests `quarantineUploadedImages` from `src/infrastructure/http/middlewares/upload.ts`, which is imported through the `@infrastructure` alias.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to build the partial multer file stub.
- The queue, store, filesystem and digest adapters are mocked at their module paths. They are the middleware's collaborators and are not neighbors in the dependency graph.

## Notes
- The digest owner is the key's **stem**, not the full key. Passing the full key would double the extension, because `image-store.ts#promote` appends the digested mime's extension. The multi-dot test is regression coverage for this.
- A broker that is configured but `unavailable` or `connecting` is treated like no broker. A pending key would answer before the file exists.
- A failed quarantine or digest fails the request instead of continuing without an image. The staged or quarantined file is cleaned up so it doesn't leak.
- The close hook is what lets controllers refuse a request without cleaning up themselves. Refusals delete the upload unless a write has claimed it (`uploadClaimed`).
- `deleteFile` defaults to resolving `true`. Mocks set in `beforeEach` or per test are not reset in this file, so the "unclaimed upload" tests call `mockClear` explicitly.
>>>>>>> core
