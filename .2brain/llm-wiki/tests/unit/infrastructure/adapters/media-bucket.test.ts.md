---
source: tests/unit/infrastructure/adapters/media-bucket.test.ts
generated_at: 2026-12-15T06:43:14.010782+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/media-bucket.test.ts

## Purpose
Unit tests for the media-bucket adapter. They check what a bucket is given once: its website configuration and the committed fixture images. The tests run against an in-memory fake S3 bucket. The module doc points to `tests/storage/` for how a real server handles the same calls.

## Key elements
- **`beforeEach` / `afterEach`**: create a temp directory (`root`) and remove it afterwards. The directory holds five files: the fixture images `a.jpg` and `thumbs/v1/a.webp` under a `seed` folder, `pending.png` under a `system` folder, a `README.md` in the `seed` folder, and a promoted `.webp` upload that sits beside the fixture folders. All are under an `images` folder.
- **`fakeBucket(failHeadWith?)`**: returns `{ objects, client }`. The client is a stubbed `S3Client` whose `send` handles only two commands:
  - `PutObjectCommand` records the key's `ContentType` and `CacheControl`.
  - `HeadObjectCommand` resolves if the key is stored. Otherwise it rejects with an `S3ServiceException` carrying status 404, or `failHeadWith` if given. When `failHeadWith` is set, every head call rejects.
  - Any other command rejects with `'unexpected command'`.
- **`syncFixtureImages` tests**:
  - Uploads the 3 fixture images under their relative keys (`images/seed/a.jpg`, `images/seed/thumbs/v1/a.webp`, `images/system/pending.png`). Content types are `image/jpeg`, `image/webp` and `image/png`, and the cache control is `IMMUTABLE_CACHE_CONTROL`. The README and the promoted upload are not uploaded.
  - A second run returns `{ uploaded: 0, skipped: 3 }`.
  - A missing fixture folder (the `system` folder) is tolerated and gives `{ uploaded: 2, skipped: 0 }`.
  - A non-404 head error (503) rejects with `S3ServiceException`, and nothing is uploaded.
- **`serveBucketAsWebsite` test**: checks that the first command sent is a `PutBucketWebsiteCommand` whose `Bucket` is `'media'`.

## Relationships
- Tests `syncFixtureImages` and `serveBucketAsWebsite` from `src/infrastructure/adapters/media-bucket.ts`.
- Imports `IMMUTABLE_CACHE_CONTROL` from `src/infrastructure/adapters/image-store.ts` to assert the cache header on uploads.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to type the partial `S3Client` fakes.

## Notes
- The fake only implements `send` and only knows `PutObject` and `HeadObject`. If the adapter starts sending other commands, these tests fail with `'unexpected command'`.
- The 404 check is the default failure path: the "not found" status makes an object count as absent and so uploadable.
- The tests do not state the rule for which files count as fixtures. They only show that `.md` files and the promoted upload sitting directly in `images` are excluded.
