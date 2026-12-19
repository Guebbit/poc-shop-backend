---
source: src/infrastructure/adapters/image.worker.ts
source_sha256: ee8b5ed81f386ed80c56dd75ef80c7656dbaff7d2ec1c7567bc3f06254fd079f
context_sha256: 9d81996e595b66b891a290647721a9d87a4c294ca4f901a91fba2551ad2aa572
generated_at: 2026-12-19T10:55:52.387416+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/image.worker.ts

## Purpose
Turns a quarantined upload into a promoted original plus a thumbnail, then writes the resulting URLs back onto the waiting document. A single pipeline, `digestQuarantinedImage`, is shared by the queued worker path and the no-broker inline path. The file sits below `@kernel`/`@modules` and cannot import them, so the writeback is an inverted port, supplied at boot by `src/app/workers.ts`.

## Key elements
- **`IMAGE_QUEUE`**: re-exported from `queue.ts` for the worker registry.
- **`digestQuarantinedImage(key, owner)`**: the shared pipeline.
  - It reads the quarantined file with `imageStore.readQuarantined`.
  - It identifies the format with `identifyImage`.
  - It runs `digestImage`, then `thumbnailImage` on the digested bytes.
  - It promotes both files with `imageStore.promote` and `imageStore.putDerivative`, and returns `DigestedImageUrls`.
  - It leaves the quarantine file in place so a retry can read it again.
- **`UnsupportedImageFormatError`**: the one permanent failure. It is thrown for an unaccepted signature or for bytes that cannot be decoded.
- **`QuarantineGoneError`**: thrown only when reading the quarantined file hits `ENOENT`. The caller acknowledges it instead of retrying.
- **`contentStem(owner, digested)`** (private): builds the shared file identity as `owner-` plus the first 24 hex characters of the SHA-256 of the re-encoded bytes.
- **`DigestedImageUrls`**: the `{ imageUrl, thumbnailUrl }` result.
- **`ImageWriteback`**: the port type `(documentId, key, urls) => Promise<boolean>`. `true` means the document now holds the urls. `false` makes the caller delete the promoted files.
- **`registerImageWritebackResolver(resolver)`**: installs the `collection -> ImageWriteback` lookup. It is called once at boot.
- **`settleWriteback`** (private): calls the writeback, then either cleans up (nothing matched) or invalidates the collection cache tag via `invalidateCacheTagsLogged` (something matched). On the matched path it also calls `imageStore.removeQuarantined`, best-effort.
- **`handleImageDigestJob` and `enqueueImageDigest`**: the queued handler and the inline fallback. The module docblock names both, but the visible content ends before their definitions.
- **`REENCODABLE_MIMES` / `isReencodableMime`** (private): the set of re-encodable formats, built from `imageRuleData` (`images.generated`) where `reencodable` is true.

## Relationships
- `src/app/workers.ts` registers the writeback resolver. It builds the resolver from `resolveImageTargets(enabledModules)`, and it is the worker registry that consumes `IMAGE_QUEUE`.
- `src/infrastructure/adapters/image.ts` provides `digestImage`, `thumbnailImage` and the `ReencodableImageMime` type.
- `src/infrastructure/adapters/image-signatures.ts` provides `identifyImage`.
- `src/infrastructure/adapters/image-store.ts` handles quarantine reads and removal, `promote`, and `putDerivative`.
- `src/infrastructure/adapters/queue.ts` owns `IMAGE_QUEUE`.
- `src/infrastructure/adapters/job-dispatch.ts` provides `dispatchJob`.
- `src/infrastructure/adapters/cache.ts` provides `invalidateCacheTagsLogged`.
- `src/infrastructure/adapters/logger.ts` is imported for logging.
- `src/infrastructure/http/middlewares/upload.ts` calls the digest synchronously with no broker, using the quarantine key as `owner` because no document exists yet.
- The module repositories (`src/modules/notes/repository.ts`, `src/modules/products/repository.ts`) and `src/infrastructure/persistence/image-writeback.ts` are neighbors in the graph. This is probably where the writeback is implemented, but the visible content does not show it.
- `docs/understand/image-processing.md#architecture` is the design reference.

## Notes
- **Retry policy.** Only `UnsupportedImageFormatError` is permanent. Every other failure, such as a storage write error or a DB error, is presumed transient and retried by `consumeFromQueue`.
- **Owner salting.** `owner` is the target document's id where one exists, so retries converge on the same file. Where none exists yet, it is the quarantine key. The salt means that cleaning up a stale run can never delete a file belonging to another document with byte-identical content.
- **Duplicate runs.** A writeback must return `true` for a duplicate run of the same job. Returning `false` would delete the winner's live files.
- **Cache invalidation.** The write that enqueued the job already cleared the collection tag before the digest ran. The second invalidation in `settleWriteback` is what makes the finished digest visible. Without it, a cached placeholder response can persist for the tag's whole TTL.
- **Resolver state.** `resolveWriteback` is `undefined` until boot registers it. That is also the state in tests that import this module.
- **Format list.** Marking a format `reencodable: false` is a YAML edit in the generated rule data.
