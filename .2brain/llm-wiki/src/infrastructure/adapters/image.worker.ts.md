---
source: src/infrastructure/adapters/image.worker.ts
source_sha256: ee8b5ed81f386ed80c56dd75ef80c7656dbaff7d2ec1c7567bc3f06254fd079f
context_sha256: a21ae55a74d5da7553abbe97c4e1d0b9b48dcb4d72efce432ad8a740c62d90f6
generated_at: 2026-12-14T10:48:56.124170+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/image.worker.ts

## Purpose
Turns a quarantined upload into a promoted original plus a thumbnail, then writes the resulting URLs back onto the waiting document. A single pipeline, `digestQuarantinedImage`, is shared by the queued worker path and the no-broker inline path. The file sits below `@kernel`/`@modules`, so it cannot import modules. The writeback is therefore an inverted port, registered at boot.

## Key elements
- `IMAGE_QUEUE`: re-exported from `queue.ts` for the worker registry.
- `digestQuarantinedImage(key, owner)`: the pipeline. It reads the quarantined file, identifies the format, re-encodes it with `digestImage`, thumbnails the re-encoded bytes with `thumbnailImage`, and then calls `imageStore.promote` and `imageStore.putDerivative`. It returns `{ imageUrl, thumbnailUrl }`. It leaves the quarantine file in place so that retries can read it again.
- `UnsupportedImageFormatError`: a permanent failure. It is thrown for a signature that is not an accepted re-encodable mime, or for bytes that cannot be decoded.
- `QuarantineGoneError`: thrown only when reading the quarantined file hits `ENOENT`. The job handler acknowledges it, because retrying cannot recover the bytes.
- Any other failure, such as a storage error, is a plain throw and is treated as transient, so it is retried.
- `ImageWriteback` type: `(documentId, key, urls) => Promise<boolean>`. It returns `true` if the document now holds the URLs. That includes a duplicate run that already wrote them. It returns `false` if nothing matched, and the caller then deletes the promoted files.
- `registerImageWritebackResolver(resolver)`: installs the `collection -> ImageWriteback | undefined` lookup. It is called once at boot.
- `DigestedImageUrls`: the interface for the two URLs.
- `contentStem(owner, digested)` (private): builds the shared file stem as `${owner}-${sha256(digested)[0..24]}`.
- `REENCODABLE_MIMES` / `isReencodableMime` (private): derived from `imageRuleData.formats` entries where `reencodable` is true.
- `settleWriteback` (private): calls the writeback. If nothing matched, it cleans up. If something matched, it removes the quarantine file (best-effort) and invalidates the collection cache tag.
- `handleImageDigestJob` and `enqueueImageDigest`: the module docblock names them as the queued handler and the inline path. They are defined beyond the visible portion of the file.

## Relationships
- `src/app/workers.ts`: supplies the writeback resolver at boot, built from `resolveImageTargets(enabledModules)`. It also uses the worker registry that this file's `IMAGE_QUEUE` export feeds.
- `src/infrastructure/adapters/image-store.ts`: provides `readQuarantined`, `promote`, `putDerivative` and `removeQuarantined`.
- `src/infrastructure/adapters/image.ts`: provides `digestImage`, `thumbnailImage` and the `ReencodableImageMime` type.
- `src/infrastructure/adapters/image-signatures.ts`: `identifyImage` detects the mime from the bytes.
- `src/infrastructure/adapters/queue.ts`: owns `IMAGE_QUEUE`.
- `src/infrastructure/adapters/job-dispatch.ts`: `dispatchJob` is imported here.
- `src/infrastructure/adapters/cache.ts`: `invalidateCacheTagsLogged` clears the collection tag after a successful writeback.
- `src/infrastructure/adapters/logger.ts`: imported here.
- `src/infrastructure/http/middlewares/upload.ts`: the module docs say it makes a synchronous, no-broker digest call and passes the quarantine key as `owner`.
- The `notes` and `products` repositories and services, and `src/infrastructure/persistence/image-writeback.ts`, are graph neighbors. Their roles are not visible in the shown portion of this file.

## Notes
- `owner` salts the content-addressed stem so that two documents uploading identical bytes never share a file. Otherwise, cleaning up one document's stale run could delete a file another document is serving. Retries for the same document still converge on the same file.
- Writeback implementations must return `true` for a duplicate run. Returning `false` makes the caller delete files that are in fact live.
- The failure split drives retry behavior: only permanent errors are dead-lettered or discarded, and everything else is retried by `consumeFromQueue`.
- Cache invalidation happens after the digest. The enqueuing write already cleared the tag, so a re-warmed response could otherwise serve the placeholder for the tag's whole TTL.
- `resolveWriteback` is `undefined` until registration runs, which is the state tests start in.
