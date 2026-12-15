---
source: tests/unit/infrastructure/adapters/image.worker.test.ts
source_sha256: 40694269f6081168123af48c6a5ff076720a8e8393343b538e01722db338e21d
context_sha256: 20cb993e81abc53615b965afb44668ac6e5df5bf9699cee6db17299d9f5af7aa
generated_at: 2026-12-14T16:14:28.955614+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image.worker.test.ts

## Purpose
Unit tests for the image digest pipeline in `image.worker.ts`: `digestQuarantinedImage` (shared pipeline), `handleImageDigestJob` (queue consumer) and `enqueueImageDigest` (called after a document with a `pendingImageKey` is persisted). The tests verify the pipeline's decisions, not image encoding or storage. sharp, the image store, the queue, job dispatch and the cache are all mocked. The file mirrors `email.worker.test.ts`'s ack / dead-letter / requeue contract and adds a case where the writeback matches no document.

## Key elements
- **`contentStemOf(owner, digested)`**: test helper that recomputes the stem as `owner-` plus the first 24 hex characters of the SHA-256 of the digested bytes. It matches `image.worker.ts#contentStem`, so a change to the hash algorithm or length moves the expectation with it.
- **Module mocks**: `image-store` (`readQuarantined`, `promote`, `putDerivative`, `removeQuarantined`, `remove`), `image` (`digestImage`, `thumbnailImage`), `image-signatures` (`identifyImage`), `queue` (`IMAGE_QUEUE = 'worker.image.digest'`), `job-dispatch` (`dispatchJob`), and `cache` (`invalidateCacheTagsLogged`). Each has a typed `mocked*` handle.
- **`primeSuccessfulDigest()`**: sets up a happy path. The image identifies as PNG, is digested and thumbnailed, and the mocked `promote` and `putDerivative` resolve with fake URL strings for the image and its thumbnail.
- **`beforeEach` / `afterAll`**: clear the mocks, silence the `logger` methods, and default `remove` and cache invalidation to resolve. `afterAll` restores the spies.
- **`describe('digestQuarantinedImage')`**:
  - The happy path reads, identifies, digests and thumbnails, then promotes both files. The thumbnail is cut from the digested bytes, and quarantine is not cleared here.
  - Bytes that do not identify as an accepted format are rejected before `digestImage` is called.
- **`describe('a body that will not decode')`**: a digest failure becomes `UnsupportedImageFormatError`, which is a permanent failure. Nothing is promoted. The job handler returns `false` and removes the quarantine file.
- **`describe('handleImageDigestJob')`** (uses `registerImageWritebackResolver` with a `writeback` mock that only resolves for `products`):
  - If the writeback matches, the job acks (`true`) and the quarantine file is cleared.
  - If the writeback rejects, the error propagates and quarantine is kept so a retry can find the bytes.
  - An ENOENT from `promote` or `putDerivative` is a storage failure and still rejects (`it.each`).
  - If the quarantine file is already gone (ENOENT on read), the job acks without calling the writeback.
  - A matching writeback invalidates the `['products']` cache tag.
  - If the writeback matches nothing, the promoted files are removed, the job still acks, and the cache is not invalidated.
  - A table of malformed jobs (missing `collection`, `documentId` or `key`, `{}`, `null`, `undefined`) is refused without digesting.

## Relationships
- Imports `digestQuarantinedImage`, `enqueueIfImagePending`, `enqueueImageDigest`, `handleImageDigestJob`, `registerImageWritebackResolver`, `UnsupportedImageFormatError` and `ImageWriteback` from **`image.worker.ts`**, the unit under test.
- Mocks **`image-store.ts`**, **`image.ts`**, **`image-signatures.ts`**, **`job-dispatch.ts`** and **`cache.ts`**, and asserts on their calls. The cache mock confirms the post-digest tag sweep.
- Imports the real **`logger.ts`** and spies on its `warn`, `error`, `info` and `debug` to silence output.
- Also mocks `@infrastructure/adapters/queue` to supply `IMAGE_QUEUE`.

## Notes
- The comments refer to `settleWriteback`: the cache tag is cleared again after the digest because the earlier clear, made when the job was enqueued, lets the placeholder response be re-cached.
- Cleanup of promoted files when the writeback matches nothing is described as applying on both the queued and the inline path.
- An already-missing quarantine file, for example after a broker outage outlasted the quarantine reaper, is acked. This is distinct from ENOENT raised by `promote` or `putDerivative`, which is retried.
- `enqueueIfImagePending`, `enqueueImageDigest` and `dispatchJob` are imported and mocked, but the visible part of the file does not show their tests.
