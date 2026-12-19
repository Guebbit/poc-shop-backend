---
source: tests/unit/infrastructure/adapters/media-bucket.test.ts
source_sha256: 2e6164b5257471d18868ccd4670f5dc250dbba3adb96fab4d5b29c1e045f2d90
context_sha256: f4defc152cc9a8dc1dea42966dd394d70e297cdd2ff78ad7dbbe05feb2e9930d
generated_at: 2026-12-19T12:44:17.647040+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/media-bucket.test.ts

## Purpose
Unit tests for the media-bucket adapter. They cover what a media bucket is given once: its website configuration, and the committed fixture images. The tests run against an in-memory fake S3 bucket. Behavior against a real server is covered separately in `tests/storage/`.

## Key elements
- **`beforeEach` / `afterEach`**: create a temp directory (`root`) holding fixture files, then remove it after each test. The files, all relative to `root`, are:
  - three fixture images: a JPEG under a `seed` folder, a WebP thumbnail under `seed/thumbs/v1`, and a PNG under a `system` folder (all inside `images/`)
  - a README in the `seed` folder, which is not an image
  - a promoted upload (a `.webp` directly in `images/`) that sits beside the fixture folders
- **`fakeBucket(failHeadWith?)`**: builds an in-memory S3 stub that handles only `PutObjectCommand` and `HeadObjectCommand`. Any other command rejects with `unexpected command`.
  - It records each put's `ContentType` and `CacheControl` in an `objects` map.
  - `HeadObject` resolves if the key exists. Otherwise it rejects with an `S3ServiceException` carrying status 404.
  - If `failHeadWith` is set, every head rejects with that status.
  - It returns `{ objects, client }`.
- **`describe('syncFixtureImages')`** tests:
  - Uploads the three fixture images under their bucket keys. Each gets its content type (`image/jpeg`, `image/webp`, `image/png`) and `IMMUTABLE_CACHE_CONTROL`. The result is `{ uploaded: 3, skipped: 0 }`. The README and the promoted upload are not uploaded.
  - A second run uploads nothing and returns `{ uploaded: 0, skipped: 3 }`.
  - A missing fixture folder (the `system` folder) is tolerated and gives `{ uploaded: 2, skipped: 0 }`.
  - A non-404 head error (503) rejects with `S3ServiceException`, and nothing is uploaded.
- **`describe('serveBucketAsWebsite')`**: checks that the first command sent is a `PutBucketWebsiteCommand` and that its `Bucket` is `'media'`.

## Relationships
- Tests `syncFixtureImages` and `serveBucketAsWebsite` from `src/infrastructure/adapters/media-bucket.ts`.
- Imports `IMMUTABLE_CACHE_CONTROL` from `src/infrastructure/adapters/image-store.ts` and asserts that uploads use it.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to type the fake `Pick<S3Client, 'send'>` clients.

## Notes
- The bucket name `'media'` and the `root` directory are passed explicitly as arguments to `syncFixtureImages`.
- The sync is idempotent. It checks for an existing object with `HeadObject` before putting, and only a 404 triggers an upload.
