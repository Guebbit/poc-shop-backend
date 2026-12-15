---
source: tests/unit/infrastructure/adapters/image-config.test.ts
generated_at: 2026-12-15T06:42:51.582240+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image-config.test.ts

## Purpose
Unit tests for the image slice's boot-time configuration check. They verify that a deployment with `NODE_MEDIA_DRIVER=s3` refuses to boot without the endpoint and credentials, and that the `local` driver (the default) requires nothing.

## Key elements
- `missing(environment)`: test helper. It calls `imageConfig.slice.inspect({ NODE_ENV: 'production', ...environment })` and returns the `.presence` result, which lists the variable names a boot would refuse.
- Test cases in `describe('image config: the media driver')`:
  - With no driver set, nothing is missing and `imageConfig().NODE_MEDIA_DRIVER` is `'local'`.
  - Under `s3`, the missing variables are `NODE_MEDIA_S3_ENDPOINT`, `NODE_MEDIA_S3_ACCESS_KEY_ID` and `NODE_MEDIA_S3_SECRET_ACCESS_KEY`, in that order.
  - The selector is trimmed and case-folded, so `' S3 '` still produces 3 missing variables.
  - A complete s3 set (endpoint, access key ID, secret) produces no missing variables.
  - An unsupported driver (`'ftp'`) gives exactly one entry in `inspect(...).invalid`.
  - The defaults are bucket `media` (`NODE_MEDIA_S3_BUCKET`) and region `garage` (`NODE_MEDIA_S3_REGION`).

## Relationships
- Imports `imageConfig` from `@infrastructure/adapters/config` (`src/infrastructure/adapters/config.ts`). This is the only code under test.
- The tests use `imageConfig` in two ways: calling it to read the resolved values, and through its `slice.inspect(env)` member to get the `presence` (missing required variables) and `invalid` (rejected values) results.

## Notes
- `missing` sets `NODE_ENV: 'production'` for presence checks, so these tests cover production boot behavior. The `ftp` test and the defaults test do not set it.
- The tests assert the order of the missing-variable list.
