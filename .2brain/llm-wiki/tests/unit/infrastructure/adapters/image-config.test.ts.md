---
source: tests/unit/infrastructure/adapters/image-config.test.ts
source_sha256: 068f5003afaf575ad90f30c95cab68d3f5d832a82ad5f842744eb74a34e892e2
context_sha256: c46428bb599ad23e66d7c1a00358f870ceb2b2c1a584a30f38744e59c9a51bb8
generated_at: 2026-12-19T12:43:08.578741+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image-config.test.ts

## Purpose
Unit tests for the image slice's boot check in the adapters config. They verify that a deployment with `NODE_MEDIA_DRIVER=s3` is refused unless the endpoint and credentials are present. They also verify that the `local` driver (the default) requires nothing.

## Key elements
- `missing(environment)`: helper that calls `imageConfig.slice.inspect({ NODE_ENV: 'production', ...environment })` and returns its `.presence` list, which holds the names of the variables a production boot would refuse.
- Test cases under `describe('image config: the media driver')`:
  - **No driver set:** nothing is missing, and `imageConfig().NODE_MEDIA_DRIVER` is `'local'`.
  - **`s3` driver with nothing else set:** `NODE_MEDIA_S3_ENDPOINT`, `NODE_MEDIA_S3_ACCESS_KEY_ID` and `NODE_MEDIA_S3_SECRET_ACCESS_KEY` are reported missing, in that order.
  - **Selector parsing:** `' S3 '` is trimmed and case-folded, so it behaves like `s3` and reports 3 missing variables.
  - **Complete s3 set:** endpoint, access key id and secret key together report nothing missing.
  - **Unknown driver:** `'ftp'` produces exactly one entry in `.invalid`.
  - **Defaults:** `NODE_MEDIA_S3_BUCKET` is `'media'` and `NODE_MEDIA_S3_REGION` is `'garage'`.

## Relationships
- Imports `imageConfig` from `@infrastructure/adapters/config` (`src/infrastructure/adapters/config.ts`), which is the only code under test. The tests use its resolved values, its inspection results (`presence` and `invalid`), and the field defaults and validation rules defined there.

## Notes
- The `missing` helper forces `NODE_ENV: 'production'`, so the presence checks are exercised as a production boot would apply them. The `ftp` test omits `NODE_ENV` and only checks `.invalid`.
- The default-value tests call `imageConfig()` with no arguments, so those assertions depend on the process environment not overriding the bucket, region or driver variables.
