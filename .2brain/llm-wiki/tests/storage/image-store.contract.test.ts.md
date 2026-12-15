---
source: tests/storage/image-store.contract.test.ts
source_sha256: 28689bbdf71136fceada76631636b881db719bc6eefc734d086299046a925115
context_sha256: 22538dc700a9acc9224dc5fd94a074dba6c04b173df32590595206d44dc82a02
generated_at: 2026-12-14T15:56:33.003542+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/storage/image-store.contract.test.ts

## Purpose
A single behavioural contract spec run against both `ImageStore` implementations: the filesystem store (over a temp directory) and the S3 store (over a real Garage container). Anything a caller of `ImageStore` may rely on is asserted once and must hold for both backends: the URLs returned by a promote, what `remove` deletes and what it leaves alone, and which files a sweep may touch. It starts a container, so it runs via `npm run test:storage`, outside the `complete` run.

## Key elements
- `Backend` (interface): one store plus three helpers the store itself can't provide: `has(key)`, `put(key)` (writes a file behind the store's back, simulating fixtures or orphans), and `read(key)`. Keys use the store's layout, i.e. an `images/` prefix followed by the file name.
- `filesystemBackend()`: creates a temp dir, points `NODE_PUBLIC_PATH` and `NODE_QUARANTINE_PATH` at it via `setEnvironment`, and returns `filesystemImageStore` with fs-based helpers and a `stop` that deletes the dir.
- `s3Backend(garage)`: builds a path-style `S3Client` (checksums `WHEN_REQUIRED`) and wraps `s3ImageStore(config, filesystemImageStore)`. Its `has` treats only a 404 as "absent" and rethrows anything else. The client is exposed for wire-level checks.
- `beforeAll` / `afterAll`: start Garage and both backends; stop the temp dir and Garage together.
- `describe.each` over `filesystem` and `s3`, with a per-case `stem()` that generates unique names because stores are shared across cases. Cases:
  - `promote` returns `/images/<name>.png` and keeps the bytes.
  - `putDerivative` returns `/images/thumbs/v1/<name>.webp`.
  - `remove` deletes the image and its thumbnail, returning `true`.
  - `remove` returns `false` for a missing image.
  - `remove` leaves alone `images/seed/` fixtures, path-traversal URLs, foreign `https://` URLs and `undefined`, all returning `false`.
  - `reapUnreferenced`:
    - Removes unreferenced originals and thumbnails, keeps those in the keep set, and reports counts in `originals.reaped` / `thumbnails.reaped`.
    - Never touches `seed/` or `system/` folders, even with an empty keep set.
    - Spares files younger than the grace period (3,600,000 ms).
- "on the wire" `describe` (S3 only): checks the stored object's `ContentType` is `image/webp` and its `CacheControl` is `public, max-age=31536000, immutable`, for both original and thumbnail.

## Relationships
- `src/infrastructure/adapters/image-store.ts`: the code under test. Imports `filesystemImageStore`, `s3ImageStore` and the `ImageStore` type.
- `tests/storage/support/garage.ts`: provides `startGarage()` and the `TestGarage` type (endpoint, region, bucket, credentials, `stop`).
- `tests/support/environment.ts`: provides `setEnvironment`, used to point the filesystem store's public and quarantine paths at the temp dir. It is imported as `@tests/environment`.

## Notes
- The filesystem backend sets environment variables globally via `setEnvironment`, which the filesystem store reads. The S3 store is also given `filesystemImageStore` as its second argument, so the same environment applies.
- The `reapUnreferenced` assertions on the count use `toBeGreaterThanOrEqual(1)` because the stores are shared across cases, so other files may also be reaped.
- `describe`, `it`, `expect`, `beforeAll` and `afterAll` are used without being imported, so they come from the test runner's globals.
