---
source: tests/unit/infrastructure/adapters/image.test.ts
source_sha256: de6c1bfa60c84c0398e39f64e84511ce01644b1588ce963d32693a6a4314e486
context_sha256: 7b954c9f7ef1ad83cfdb98a96cbf503148cb9b1c17b5553290e7cc26d7f466a6
generated_at: 2026-12-14T16:14:10.088832+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image.test.ts

## Purpose
Unit tests for the sharp-based image adapter. They run against real sharp and real encoded bytes, so they can verify what actually comes out (format, dimensions, whether EXIF survives) rather than only that sharp was called. sharp is native and fast enough for this to remain a unit test.

## Key elements
- `metadataOf(buffer)`: helper that wraps `sharp(buffer).metadata()`.
- `makeImage(format, width, height, withExif?)`: builds a solid-colour PNG, JPEG or WebP fixture buffer. With `withExif` it embeds `Copyright` and `Make` in IFD0.
- `describe('digestImage')` covers:
  - The output format matches the input MIME type for png, jpeg and webp, with no conversion.
  - EXIF metadata is stripped.
  - The longest edge is capped at `NODE_IMAGE_MAX_DIMENSION`. A 400x200 image with a cap of 50 becomes 50x25.
  - Images already under the cap keep their resolution.
  - `NODE_IMAGE_MAX_DIMENSION` is read at call time, not import time.
  - Non-image bytes reject with `/unsupported image format/`.
  - Inputs over `NODE_IMAGE_MAX_INPUT_PIXELS` reject with `/exceeds pixel limit/`. This is the decompression-bomb guard.
- `describe('thumbnailImage')` covers:
  - Output is always WebP, whatever the source format.
  - The longest edge is capped at `NODE_IMAGE_THUMBNAIL_DIMENSION`. A 400x800 image with a cap of 32 becomes 16x32.
  - EXIF is stripped.
  - Non-image bytes reject with `/unsupported image format/`.

## Relationships
- Tests `digestImage` and `thumbnailImage` from `src/infrastructure/adapters/image.ts`, imported through the `@infrastructure/adapters/image` alias.
- Uses `setEnvironment` from `tests/support/environment.ts`, imported as `@tests/environment`, to set the `NODE_IMAGE_*` limits per test.

## Notes
- Only `sharp` is used directly, and nothing is mocked.
- The file never resets the environment itself. Any reset between tests would have to come from shared test setup, which is not visible here.
- The "call time, not import time" test calls `setEnvironment` twice within one test and expects the second value to take effect.
