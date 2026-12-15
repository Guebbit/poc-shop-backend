---
source: tests/storage/media-bucket.test.ts
source_sha256: 1493021401247bcc03379e57b16f98d410bf00926ccd891f59c3bbacc5e8dac6
context_sha256: 8d6d7a3d41c3169041a6f9e425491de27d894233e3c632eeb4abb93c2fecce00
generated_at: 2026-12-14T15:56:44.965582+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/storage/media-bucket.test.ts

## Purpose
Integration test that runs the media-bucket setup calls against a real Garage S3 server started in a container. It checks what the server does with those calls: a bucket website is not served until enabled, then serves a fixture image with the stored headers, and a repeat sync uploads nothing. The logic itself is covered by the unit test in `tests/unit/infrastructure/adapters/media-bucket.test.ts`. This file covers the real server's behavior. It runs outside `complete`, via `npm run test:storage`.

## Key elements
- `beforeAll` / `afterAll`: start Garage with `startGarage()`, build an S3 client with `createS3Client` from the Garage connection details, and create a temp directory (`root`) holding a single throwaway fixture image written by the test itself. Teardown stops Garage and removes the temp directory.
- `getFromWebsite(key)`: sends a GET to `garage.webEndpoint` using `node:http` with `Host: <bucket>.web.garage`. It resolves to the status and headers. It uses `node:http` because `fetch` can't set the Host header.
- Test cases in `describe('a fresh media bucket')`:
  - After `syncFixtureImages`, the website returns 404 because it has not been switched on.
  - After `serveBucketAsWebsite`, the fixture returns 200 with `content-type: image/jpeg` and `cache-control` equal to `IMMUTABLE_CACHE_CONTROL`.
  - A missing key and a folder path both return 404, never a listing.
  - A second `syncFixtureImages` returns `{ uploaded: 0, skipped: 1 }`.

## Relationships
- `src/infrastructure/adapters/image-store.ts`: supplies `createS3Client` (the client is built "as the app builds one") and `IMMUTABLE_CACHE_CONTROL`, which the served header is compared against.
- `src/infrastructure/adapters/media-bucket.ts`: supplies the code under test, `syncFixtureImages` and `serveBucketAsWebsite`.
- `tests/storage/support/garage.ts`: supplies `startGarage` and the `TestGarage` type. The test reads its `endpoint`, `webEndpoint`, `bucket`, `region`, `accessKeyId`, `secretAccessKey` and `stop()`.

## Notes
- The cases share one Garage instance and depend on running in order. The first sync happens in test 1, the website is enabled in test 2, and tests 3 and 4 rely on that earlier state.
- The first test must run before `serveBucketAsWebsite` is called, since it asserts the 404 from the not-yet-enabled website.
- The fixture image exists only inside the temp directory the test creates; it is not a file in the repository.
