---
source: src/infrastructure/adapters/media-bucket.ts
source_sha256: 5924aecc33b3d764891be239fc90c076f13e5ac57bfdaec12f9541a2e9d04b71
context_sha256: 9b324c9dee1a6f9f395c0eca758a858b6a50927ec66b7d97180e6bf9ba37a653
generated_at: 2026-12-14T10:51:04.591769+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/media-bucket.ts

## Purpose
One-time bucket preparation for stacks using the S3 storage driver. It switches on the bucket's website endpoint (the edge reads `/images/*` from it) and uploads the committed fixture images (`public/images/seed/`, `public/images/system/`) into the bucket. Without this, seeded images would 404, because the fixtures ship in the app image but `/images/*` is served from the bucket.

## Key elements
- `syncFixtureImages(client, bucket, root)`: Walks the fixture folders under `<root>/images/`. For each file, it sends a `HeadObjectCommand` and uploads with `PutObjectCommand` only if the key is missing. It returns a `FixtureSyncResult`. It throws if a file can't be read or if the bucket refuses a request other than "not found".
- `serveBucketAsWebsite(client, bucket)`: Sends `PutBucketWebsiteCommand` with `IndexDocument.Suffix = 'index.html'` and no error document. It is idempotent and resolves to `void`.
- `FixtureSyncResult`: `{ uploaded, skipped }` counts.
- `fixtureFiles` (internal): Lists `.jpg`, `.png` and `.webp` files under `seed` and `system` recursively. It maps each to a posix-separated bucket key relative to `root`, plus the file path. A missing folder (`ENOENT`) counts as empty; other errors are rethrown.
- `FIXTURE_FOLDERS` and `CONTENT_TYPE_OF` (internal): the folder allowlist and the extension-to-content-type map.

## Relationships
- `image-store.ts`: Provides `IMAGES_SEGMENT`, `IMMUTABLE_CACHE_CONTROL` and `isMissingObject`. Fixtures are uploaded with the same headers as promoted uploads: a closed content type and a year-long immutable cache.
- `scripts/db/sync-media.ts`: Listed as a graph neighbor. This page does not show how it uses this file.
- `tests/storage/media-bucket.test.ts` and `tests/unit/infrastructure/adapters/media-bucket.test.ts`: Tests for this module. Both client parameters are typed `Pick<S3Client, 'send'>` so a unit test can fake them.
- `logger.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts`: Graph neighbors with no interaction visible in this file.

## Notes
- Existing keys are skipped, never overwritten. Fixtures are named once and never edited in place, so a repeat run costs one HEAD per file.
- Only the `seed` and `system` folders are synced. Promoted uploads and thumbnails are out of scope.
- Files with other extensions (e.g. a README) are ignored.
- Garage answers 404 for every key unless the website endpoint is enabled on the bucket.
