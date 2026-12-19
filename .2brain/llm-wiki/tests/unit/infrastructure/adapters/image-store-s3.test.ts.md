---
source: tests/unit/infrastructure/adapters/image-store-s3.test.ts
source_sha256: a345cba2190f3af21583fa99076bc8535b934cf76e91a7ef08787cda01b50776
<<<<<<< HEAD
context_sha256: 1a1831660fe9129749da6626a3167303b56f0191760fab2c354a050cf9d4cb16
generated_at: 2026-12-14T16:13:47.848335+00:00
=======
context_sha256: 8bb85791c113fa6ae7a7a991b6e886f85418e2ce4fdf862816c1c7793d2e6785
generated_at: 2026-12-19T06:34:18.275988+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image-store-s3.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Unit tests for the S3 image store's own logic: listing pagination, reporting only deletions that actually happened, grace-period reaping, and the driver switch. They run against an in-memory fake bucket rather than a real server. Behavior against a real S3 server is covered separately in `tests/storage/`.

## Key elements
- `PAGE` (= 2): the listing page size. It is small so that a few keys exercise paging.
- `fakeBucket()`: an in-memory stand-in for `S3Client.send`. It handles `PutObjectCommand`, `HeadObjectCommand`, `DeleteObjectCommand`, `DeleteObjectsCommand` and `ListObjectsV2Command`, and rejects any other command. It returns `objects`, `sent` (a record of every command), `refused` (keys that `DeleteObjects` reports as `AccessDenied` in `Errors` and leaves in the bucket) and `client`.
  - `HeadObjectCommand` on a missing key rejects with a 404 `NotFound` `S3ServiceException`.
  - Listing honours `Prefix`, `Delimiter: '/'` (flat keys only) and a continuation token. The token is the last key returned, as in S3.
- `storeOver()`: builds a store with `createS3ImageStore(client, 'media', filesystemImageStore)`, so the local store acts as the quarantine.
- `anObject()`: a fake object dated 1970, old enough that no grace period spares it. It is declared after the first `describe`.
- `describe('createS3ImageStore')` cases:
  - Writes carry the mime type and `public, max-age=31536000, immutable`. Keys include `images/abc.jpg` and a derivative key under `images/thumbs/`, with type `image/webp`.
  - `remove` returns `false` and sends no `DeleteObjectCommand` when the image is missing.
  - `remove` returns `false` and logs `Could not delete a stored image.` when the server fails, instead of rejecting.
  - `reapUnreferenced` follows continuation tokens through the whole listing.
  - `reapUnreferenced` spares objects younger than the grace period, and objects with no `LastModified`.
  - A delete the server refuses is not counted as reaped, and a warning is logged with the key and code.
  - Listing uses a delimiter, so `images/seed/` and `images/system/` are never reap candidates.
  - The three quarantine methods (`quarantine`, `readQuarantined`, `removeQuarantined`) are delegated to the store passed in.
- `describe('imageStore, by driver')`:
  - With the local driver, `imageStore` delegates to `filesystemImageStore`.
  - With `NODE_MEDIA_DRIVER=s3` and no `NODE_MEDIA_S3_ENDPOINT`, `imageStore.remove` throws an error naming that variable.

## Relationships
- `@infrastructure/adapters/image-store` (`src/infrastructure/adapters/image-store.ts`): the module under test. It supplies `createS3ImageStore`, `filesystemImageStore`, `imageStore` and the `ImageStore` type.
- `src/infrastructure/adapters/logger.ts`: the `logger` is spied on and silenced to assert the error and warning log calls.
- `src/domain-primitives/time.ts`: supplies `HOUR_MS`, used as the reaping grace period.
- `tests/support/environment.ts`: `setEnvironment` sets the driver and endpoint variables for the driver-switch test.
- `tests/support/stub.ts`: `asStub` casts partial objects to `Pick<S3Client, 'send'>`.
- `src/infrastructure/adapters/cache.ts`, `tests/unit/scripts/ci/known-until.test.ts` and `tests/unit/scripts/docs/document-facts.test.ts`: graph neighbors with no visible interaction in this file.

## Notes
- Real-server behavior lives in `tests/storage/`; this file only checks the store's own logic against the fake.
- Spies on `logger` and `filesystemImageStore.remove` are restored manually with `mockRestore()` at the end of each test.
>>>>>>> core
