---
source: tests/unit/infrastructure/adapters/image-store-s3.test.ts
source_sha256: a345cba2190f3af21583fa99076bc8535b934cf76e91a7ef08787cda01b50776
context_sha256: 8bb85791c113fa6ae7a7a991b6e886f85418e2ce4fdf862816c1c7793d2e6785
generated_at: 2026-12-19T12:43:26.090661+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image-store-s3.test.ts

## Purpose
Unit tests for the S3 image store's own logic: listing pagination, reporting only deletes that actually happened, quarantine delegation, and the driver switch. They run against an in-memory fake bucket. Behavior against a real S3 server is covered separately in `tests/storage/`.

## Key elements
- **`PAGE`**: listing page size (2), kept small so a few keys exercise paging.
- **`fakeBucket()`**: returns `{ objects, sent, refused, client }`. `client` is a stubbed `S3Client` with only `send`.
  - It handles `PutObjectCommand`, `HeadObjectCommand` (rejects with a 404 `S3ServiceException` when the key is missing), `DeleteObjectCommand`, `DeleteObjectsCommand` and `ListObjectsV2Command`. Any other command rejects.
  - `sent` records every command.
  - `refused` holds keys that `DeleteObjects` reports in `Errors` as `AccessDenied` and leaves in the bucket.
  - Listing honours `Prefix`, `Delimiter: '/'` (keys below a sub-prefix are excluded) and the continuation token. The token is the last key returned.
- **`storeOver()`**: builds `createS3ImageStore(client, 'media', filesystemImageStore)`, so the local store acts as the quarantine.
- **`anObject()`**: a fake object dated at epoch 0, so no grace period spares it. It is a `const` declared after the first `describe` block and only used inside test callbacks.
- **`describe('createS3ImageStore')`** tests:
  - writes carry the mime type and `public, max-age=31536000, immutable`. The tests cover `promote` (stored under an `images/` key with a `.jpg` extension) and `putDerivative` (stored under an `images/thumbs/v1/` key with a `.webp` extension).
  - `remove` returns `false` and sends no `DeleteObjectCommand` when the image is absent.
  - `remove` returns `false`, and logs `Could not delete a stored image.`, when the server fails.
  - `reapUnreferenced` follows continuation tokens. With 5 objects and one referenced, `originals` is `{ checked: 5, reaped: 4 }`.
  - `reapUnreferenced` spares objects younger than the grace period and objects with no `LastModified`.
  - A refused delete is not counted as reaped and is logged as a warning with its key and code.
  - The delimiter keeps `images/seed/` and `images/system/` out of the reap candidates.
  - `quarantine`, `readQuarantined` and `removeQuarantined` are passed through to the store that was supplied.
- **`describe('imageStore, by driver')`** tests:
  - With the local driver, `imageStore.remove` delegates to `filesystemImageStore.remove`.
  - With `NODE_MEDIA_DRIVER: 's3'` and no `NODE_MEDIA_S3_ENDPOINT`, `imageStore.remove` throws an error naming that variable.

## Relationships
- **`src/infrastructure/adapters/image-store.ts`**: the code under test (`createS3ImageStore`, `filesystemImageStore`, `imageStore`, `ImageStore`).
- **`src/infrastructure/adapters/logger.ts`**: the `logger` export is spied on and mocked to assert the failure and refusal logging.
- **`src/domain-primitives/time.ts`**: supplies `HOUR_MS`, used as the grace period for reaping.
- **`tests/support/stub.ts`**: `asStub` casts the fake `send` object to `Pick<S3Client, 'send'>`.
- **`tests/support/environment.ts`**: `setEnvironment` sets the driver and endpoint env vars for the driver-switch test.
- **`src/infrastructure/adapters/cache.ts`**, **`tests/unit/scripts/ci/known-until.test.ts`** and **`tests/unit/scripts/docs/document-facts.test.ts`**: no direct interaction is visible in this file.

## Notes
- `setEnvironment` is called in the s3 test without any visible reset in this file. Any reset must come from shared test setup, which is not visible here.
- `imageStore.remove` is expected to throw synchronously, not return a rejected promise.
- The test named `lists with a delimiter…` relies on the fake treating `Delimiter: '/'` as "exclude keys with a further `/` after the prefix".
