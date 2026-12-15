---
source: tests/unit/infrastructure/adapters/media-bucket.test.ts
generated_at: 2026-12-14T16:17:02.309008+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/media-bucket.test.ts

## Purpose
Unit tests for the media-bucket adapter's two operations: pointing a bucket at its website configuration (`serveBucketAsWebsite`) and uploading the committed fixture images (`syncFixtureImages`). They run against an in-memory fake S3 client. The module docstring says what a real server does with the same calls is covered in `tests/storage/`.

## Key elements
- `root` / `beforeEach` / `afterEach`: create a temp directory per test and remove it afterwards. It is populated with fixture files in `seed/` and `system/` folders under an `images/` subfolder (including a `thumbs/v1/` webp), a non-image `README.md` in the seed folder, and a promoted `.webp` placed directly under `images/` beside the fixture folders.
- `fakeBucket(failHeadWith?)`: builds a stub S3 client whose `send` handles only `PutObjectCommand` and `HeadObjectCommand`.
  - `PutObject` records the key's content type and cache control in a map.
  - `HeadObject` resolves if the key is stored, and otherwise rejects with an `S3ServiceException` carrying status 404.
  - If `failHeadWith` is set, `HeadObject` always rejects with that status.
  - Any other command rejects with `unexpected command`.
- `describe('syncFixtureImages')` cases:
  - Uploads the three fixture images under their bucket keys (`images/seed/a.jpg`, `images/seed/thumbs/v1/a.webp`, `images/system/pending.png`) with the right content types (`image/jpeg`, `image/webp`, `image/png`) and `IMMUTABLE_CACHE_CONTROL`. Result is `{ uploaded: 3, skipped: 0 }`.
  - A second run uploads nothing (`{ uploaded: 0, skipped: 3 }`).
  - A missing fixture folder (`images/system`) is tolerated and gives `{ uploaded: 2, skipped: 0 }`.
  - A non-404 head error (503) rejects with `S3ServiceException`, and nothing is uploaded.
- `describe('serveBucketAsWebsite')`: checks that the first command sent is a `PutBucketWebsiteCommand` with `Bucket: 'media'`.

## Relationships
- Imports `syncFixtureImages` and `serveBucketAsWebsite` from `src/infrastructure/adapters/media-bucket.ts`, which is the code under test.
- Imports `IMMUTABLE_CACHE_CONTROL` from `src/infrastructure/adapters/image-store.ts` and uses it as the expected `CacheControl` on uploaded fixtures.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to type the fake client as `Pick<S3Client, 'send'>`.

## Notes
- Only the three fixture images are uploaded. The seed folder's `README.md` and the promoted `.webp` directly under `images/` are not. The file's comment calls promoted uploads "the bucket's own business".
- A non-404 existence-check failure must abort the sync rather than overwrite, which is why the fake can force a status code.
- The bucket name `'media'` and the root directory are passed explicitly to both functions.
