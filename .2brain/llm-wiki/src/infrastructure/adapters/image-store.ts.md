---
source: src/infrastructure/adapters/image-store.ts
source_sha256: 78fbfe22a9eeac095ff6a76765fa609be6c588936a138238e6ba9d5ddd0382d3
context_sha256: 88e8613eb6d07c6377dad1ce9031706645ae26736b8c4a6b5a5a13b098f6c57c
generated_at: 2026-12-19T10:55:17.861014+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/image-store.ts

## Purpose
This file is the image storage port. It is the only place that turns an `imageUrl` into a filesystem path or bucket key. Callers treat `imageUrl` as an opaque handle, so changing where uploads live (local disk or an S3-compatible bucket) only touches this module. The backend is chosen by `NODE_MEDIA_DRIVER`.

## Key elements
- **`ImageStore` (interface)** is the contract every backend implements:
  - `quarantine(stagedPath)` moves a staged upload into durable storage outside `NODE_PUBLIC_PATH` and returns an opaque key. It throws on failure.
  - `readQuarantined(key)` returns the raw bytes. It throws if nothing is stored under that key.
  - `removeQuarantined(key)` deletes a quarantined upload. It never rejects.
  - `promote(stem, digested, mime)` publishes a re-encoded original under a name derived from its own bytes and returns the `imageUrl` to persist. It throws on failure.
  - `putDerivative(stem, thumbnail)` publishes a thumbnail under the same `stem`, at `thumbs/<version>/<stem>.webp`. It throws on failure.
  - `remove(imageUrl)` deletes the image and its thumbnail. It never rejects. Anything the store doesn't own (absolute URLs, paths outside the root, `undefined`) is a no-op.
  - `reapUnreferenced(keep, minAgeMs)` sweeps promoted originals and thumbnails whose basename isn't in `keep`. Files younger than `minAgeMs` are skipped. `images/seed/` and `images/system/` are never touched.
- **`ReapedImages`** is the result of a sweep, with a `ReapResult` each for `originals` and `thumbnails`.
- **`filesystemImageStore`** is the local implementation. It stores files under `NODE_PUBLIC_PATH/images/` and addresses them as `/images/<name>`. The file also imports the S3 client and command classes, but the backend code isn't visible in the excerpt.
- **`IMAGES_SEGMENT`** (`'images'`) is the directory name, key prefix and URL segment. These must agree because `express.static` serves `NODE_PUBLIC_PATH` at the site root.
- **`publicRoot()`** returns the resolved `NODE_PUBLIC_PATH`.
- **`quarantineRoot()`** returns the resolved `NODE_QUARANTINE_PATH`.
- **`thumbnailsDirectory(root)`** returns `<root>/images/thumbs/<version>`.
- **Internal helpers:**
  - `resolveUnderPublicRoot` maps an `imageUrl` to a path and returns `undefined` if it would escape the root.
  - `isRemoteUrl` detects scheme-based and protocol-relative URLs.
  - `writeAtomically` wraps `writeFileAtomically`.
  - `thumbnailFilename` and `EXTENSION_OF` derive the thumbnail name and the per-MIME extensions.

## Relationships
- **`filesystem.ts`** supplies the low-level primitives: `deleteFile`, `moveFile`, `pruneUnreferenced`, `toPosixPath`, `writeFileAtomically` and the `ReapResult` type.
- **`config.ts`** supplies `imageConfig()`, which provides `NODE_PUBLIC_PATH` and `NODE_QUARANTINE_PATH`.
- **`image.ts`** supplies the `ReencodableImageMime` type. It also produces the digested and thumbnail bytes that `promote` and `putDerivative` store.
- **`logger.ts`** is imported for logging.
- **`image.worker.ts`** derives the `stem` from the digested bytes and passes it to both `promote` and `putDerivative`. Its ack policy depends on those methods throwing.
- **`src/infrastructure/http/middlewares/upload.ts`** stages uploads. This store's `quarantine` takes over from there, and the staging directory is separate from the quarantine root.
- **`media-bucket.ts`** is a likely home for the bucket side. The excerpt doesn't confirm this.
- **`orphaned-images.ts`** and **`src/app/jobs.ts`** are related through the sweep. That is probably the caller of `reapUnreferenced`, but the excerpt doesn't show it.

## Notes
- Names are content-derived, so concurrent or duplicate digest runs of the same input converge on identical files. Different inputs can't collide, so a stale run's cleanup can't delete a newer run's file.
- Thumbnails reuse the original's stem rather than hashing their own bytes. This lets `remove` find a thumbnail from the main filename alone.
- URLs are served `immutable, 1y`, so the thumbnail version must be bumped instead of overwriting files in place. Writes are atomic (temp file plus rename) so a mid-write request can't cache a partial image.
- `resolveUnderPublicRoot` is security-relevant. `imageUrl` is client-supplied and `uri-reference` allows `/../../etc/passwd`, so it rejects any path outside the root, including the root itself.
- The quarantine directory must survive restarts. The `tmp/quarantine` default is for local development only, and deployments should mount a volume via `NODE_QUARANTINE_PATH`.
- The "never rejects" methods (`remove`, `removeQuarantined`) are meant to be safe on error paths. The "throws" methods (`quarantine`, `promote`, `putDerivative`) are meant to fail the request or trigger a job retry.
