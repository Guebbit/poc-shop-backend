---
source: tests/unit/infrastructure/adapters/image-store-s3.test.ts
source_sha256: a345cba2190f3af21583fa99076bc8535b934cf76e91a7ef08787cda01b50776
context_sha256: 1a1831660fe9129749da6626a3167303b56f0191760fab2c354a050cf9d4cb16
generated_at: 2026-12-14T16:13:47.848335+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image-store-s3.test.ts

## Purpose
Unit tests for the S3 image store's own logic: paging through listings, deleting only what exists, sweeping unreferenced objects, and the local/s3 driver switch. They run against an in-memory fake bucket rather than a real server. Behavior against a real S3 server is covered separately in `tests/storage/`.

## Key elements
- `PAGE` (= 2): listing page size, kept small so a few keys exercise paging.
- `fakeBucket()`: in-memory bucket exposing `objects` (key → `{type, cache, at}`), `sent` (every command received), `refused` (keys that `DeleteObjectsCommand` reports as `AccessDenied` in `Errors` and leaves in place), and a stubbed `client` with only `send`. It handles `PutObjectCommand`, `HeadObjectCommand` (404 `S3ServiceException` when missing), `DeleteObjectCommand`, `DeleteObjectsCommand` and `ListObjectsV2Command`. Any other command is rejected as "unexpected command". Listing honours `Prefix`, `Delimiter: '/'` (no nested keys) and a continuation token that is the last key returned.
- `storeOver()`: builds `createS3ImageStore(client, 'media', filesystemImageStore)` over a fresh fake, with the local store as the quarantine.
- `anObject()`: an object dated 1970, so no grace period spares it.
- `describe('createS3ImageStore')` covers:
  - Writes carry the mime type and a year-long immutable cache header (`public, max-age=31536000, immutable`). `promote` stores an `images/<id>.jpg` key for a JPEG and `putDerivative` stores an `images/thumbs/v1/<id>.webp` key.
  - `remove` returns `false` and sends no delete for a missing image.
  - `remove` returns `false`, and logs `Could not delete a stored image.`, when the server fails.
  - `reapUnreferenced` follows continuation tokens. With 5 objects and one referenced, the result is `{ checked: 5, reaped: 4 }`.
  - It spares objects younger than the grace period and objects with no age.
  - It does not count a refused delete, and logs a warning with `key` and `code`.
  - It lists with a delimiter, so `images/seed/` and `images/system/` are never candidates.
  - The quarantine trio (`quarantine`, `readQuarantined`, `removeQuarantined`) is delegated to the store passed in.
- `describe('imageStore, by driver')`: with the local driver, `imageStore.remove` delegates to `filesystemImageStore.remove`. With `NODE_MEDIA_DRIVER: 's3'` and no `NODE_MEDIA_S3_ENDPOINT`, it throws an error naming that variable.

## Relationships
- `src/infrastructure/adapters/image-store.ts`: the code under test (`createS3ImageStore`, `filesystemImageStore`, `imageStore`, `ImageStore`).
- `src/infrastructure/adapters/logger.ts`: the `logger` is spied on to check failure and refusal logging.
- `src/domain-primitives/time.ts`: supplies `HOUR_MS`, used as the grace period for sweeps.
- `tests/support/stub.ts`: `asStub` types the partial `send`-only S3 client.
- `tests/support/environment.ts`: `setEnvironment` sets the driver and endpoint variables (imported as `@tests/environment`).
- `src/infrastructure/adapters/cache.ts` and `tests/unit/scripts/docs/document-facts.test.ts` are graph neighbors, but this file does not use them directly.

## Notes
- The fake's token is the last key returned, as in S3, so a delete between pages moves nothing.
- `anObject` is declared after the first `describe` block but is only called inside tests, so it is defined by the time they run.
- Spies on `logger` and `filesystemImageStore` are restored manually with `mockRestore()` inside the tests.
