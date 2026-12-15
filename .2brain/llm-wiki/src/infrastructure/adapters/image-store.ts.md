---
source: src/infrastructure/adapters/image-store.ts
source_sha256: 78fbfe22a9eeac095ff6a76765fa609be6c588936a138238e6ba9d5ddd0382d3
context_sha256: bfd95e148a121195d5835957218e851342b328b8a7690e0abf638676a652d5b8
generated_at: 2026-12-14T10:48:21.462023+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/image-store.ts

## Purpose
The single port through which the rest of the codebase stores, reads and deletes uploaded images. `imageUrl` is treated as an opaque handle: only this module knows whether it names a file under `public/`, a bucket object, or something it does not own. Nothing outside this file should turn an `imageUrl` into a filesystem path. Two backends exist, chosen by `NODE_MEDIA_DRIVER`: local disk under `NODE_PUBLIC_PATH/images/`, and an S3-compatible bucket.

## Key elements
- **`ImageStore` (interface)** – the contract, with these methods:
  - `quarantine(stagedPath)` – moves a staged upload into durable storage that is not publicly served and returns an opaque key. Throws on failure.
  - `readQuarantined(key)` – returns the raw bytes for the digest step. Throws if nothing is there.
  - `removeQuarantined(key)` – deletes a quarantined upload without promoting it. Never rejects.
  - `promote(stem, digested, mime)` – publishes a re-encoded original under a name derived from its own bytes and returns the url to persist. Throws on failure.
  - `putDerivative(stem, thumbnail)` – publishes a WebP thumbnail under the same `stem` at `thumbs/<version>/<stem>.webp`. Throws on failure.
  - `remove(imageUrl)` – deletes an image and its thumbnail. Never rejects. It is a no-op for anything the store does not own.
  - `reapUnreferenced(keep, minAgeMs)` – deletes promoted originals and thumbnails whose basename is not in `keep`. Skips `images/seed/` and `images/system/`. Returns `ReapedImages`.
- **`ReapedImages`** – result of a sweep, with `originals` and `thumbnails` each a `ReapResult`.
- **`filesystemImageStore`** – the local-disk implementation. In the visible portion, `quarantine` takes the basename of the staged path, creates the quarantine root on demand, and moves the file there.
- **`IMAGES_SEGMENT`** (`'images'`) – serves as the directory, the bucket key prefix and the URL segment.
- **`publicRoot()`** – resolves `NODE_PUBLIC_PATH`.
- **`quarantineRoot()`** – resolves `NODE_QUARANTINE_PATH`.
- **`thumbnailsDirectory(root)`** – returns `<root>/images/thumbs/<version>`.
- **Internal helpers:**
  - `resolveUnderPublicRoot` – maps an `imageUrl` to a path and rejects anything outside the root.
  - `isRemoteUrl` – detects absolute and protocol-relative URLs.
  - `writeAtomically` – wraps `writeFileAtomically`.
  - `thumbnailFilename` – derives the `.webp` name from a stem.
  - `EXTENSION_OF` – maps mime type to extension, built from `imageRuleData.formats`.

The file imports the S3 client commands, which indicates a bucket-backed store that is not visible in the portion shown.

## Relationships
- **`src/infrastructure/adapters/filesystem.ts`** – supplies `moveFile`, `deleteFile`, `pruneUnreferenced`, `toPosixPath`, `writeFileAtomically` and the `ReapResult` type.
- **`src/infrastructure/adapters/config.ts`** – `imageConfig()` provides `NODE_PUBLIC_PATH` and `NODE_QUARANTINE_PATH`.
- **`src/infrastructure/adapters/image.ts`** – supplies the `ReencodableImageMime` type. Its `digestImage` and `thumbnailImage` produce the buffers passed to `promote` and `putDerivative`.
- **`src/infrastructure/adapters/image.worker.ts`** – derives the `stem` once from the digested bytes and passes it to both `promote` and `putDerivative`. The docs refer to its ack policy for retrying after a failed promote.
- **`src/infrastructure/adapters/logger.ts`** – imported for logging.
- **`src/infrastructure/http/middlewares/upload.ts`** – stages uploads with multer. The quarantine docs contrast this ephemeral staging with durable quarantine.

## Notes
- **Content-addressed names.** `promote` names files from the digested bytes. Identical input converges on the same file, different input never collides, and a stale run's cleanup cannot delete a newer run's file. The URL also changes only when the content does.
- **Thumbnails and `remove`.** `putDerivative` uses the original's `stem`, not the thumbnail's hash, so `remove` can find the thumbnail from the main image's filename alone.
- **Thumbnail versioning.** All URLs are served `immutable, 1y`. When quality settings change, bump the thumbnail version segment instead of overwriting files. The version and the accepted formats come from the generated `imageRuleData`.
- **Error policy.** Write-path methods (`quarantine`, `promote`, `putDerivative`) throw so requests and jobs fail or retry. Cleanup methods (`remove`, `removeQuarantined`) never reject.
- **Path-traversal guard.** `imageUrl` is client-supplied, and `uri-reference` permits values like `/../../etc/passwd`. `resolveUnderPublicRoot` joins it to the public root, since `path.resolve(root, '/images/x')` would otherwise return the machine root. It returns `undefined` for anything outside the root, including the root itself.
- **Remote URLs.** `isRemoteUrl` exists so deleting a record whose image is a configured default URL does not try to unlink `public/https://…`.
- **Atomic writes.** Targets are written via a temp file and rename, so a concurrent request cannot cache a half-written image for a year.
- **Quarantine location.** It must be outside `NODE_PUBLIC_PATH` and durable across restarts. The `tmp/quarantine` default is for local dev only, and real deployments must mount their own `NODE_QUARANTINE_PATH`.
- **Reaping.** Reaping uses a `minAgeMs` grace period because an upload is promoted just before its row is saved.
