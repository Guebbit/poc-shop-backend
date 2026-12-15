---
source: tests/unit/infrastructure/adapters/image-config.test.ts
generated_at: 2026-12-14T16:13:16.632882+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image-config.test.ts

## Purpose
Unit tests for the image slice's boot check on the media driver. A deployment with `NODE_MEDIA_DRIVER=s3` must supply the endpoint and credentials or it refuses to boot. A deployment on `local` (the default) needs nothing extra.

## Key elements
- `missing(environment)`: local helper. It calls `imageConfig.slice.inspect` with `NODE_ENV: 'production'` merged with the given environment, and returns the `.presence` list, which holds the names of required variables that are absent.
- Test cases in the `image config: the media driver` suite:
  - With no driver set, nothing is missing and `imageConfig().NODE_MEDIA_DRIVER` is `'local'`.
  - Under `s3`, the missing variables are `NODE_MEDIA_S3_ENDPOINT`, `NODE_MEDIA_S3_ACCESS_KEY_ID` and `NODE_MEDIA_S3_SECRET_ACCESS_KEY`, in that order.
  - The selector value `' S3 '` is trimmed and case-folded, so it still counts as `s3` (3 missing).
  - A complete s3 set (endpoint plus both keys) reports nothing missing.
  - `NODE_MEDIA_DRIVER: 'ftp'` yields exactly one entry in `.invalid`.
  - Defaults are bucket `media` (`NODE_MEDIA_S3_BUCKET`) and region `garage` (`NODE_MEDIA_S3_REGION`).

## Relationships
- Imports `imageConfig` from `@infrastructure/adapters/config` (`src/infrastructure/adapters/config.ts`). That is the only code under test. The tests call it in two ways: `imageConfig()` returns the resolved values, and `imageConfig.slice.inspect(env)` returns `presence` and `invalid` diagnostics.

## Notes
- `missing` always sets `NODE_ENV: 'production'`, so the presence checks run under a production environment. The `ftp` test does not set it.
- Only the `presence` and `invalid` diagnostics are asserted here. Whether `imageConfig()` itself throws on a bad environment is not tested.
