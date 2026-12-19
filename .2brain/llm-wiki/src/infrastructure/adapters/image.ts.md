---
source: src/infrastructure/adapters/image.ts
source_sha256: ceca05e9c79264a999377ba524371255765e3c6d48b41343795dee596a54f37c
context_sha256: 43ddda570e3498bad1194ae17fdbb06b9ab0849a0a254b5bc1420f9b016eb7d1
generated_at: 2026-12-19T10:55:32.181185+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/image.ts

## Purpose
A thin wrapper around `sharp` that provides the two Buffer→Buffer image transforms used for uploads: `digestImage` (sanitize and re-encode an original) and `thumbnailImage` (produce a WebP thumbnail). All sharp-specific code is kept in this file, so replacing the library means rewriting these two functions rather than changing callers across the codebase.

## Key elements
- `ReencodableImageMime`: a type derived from the `reencodable` entries of `imageRuleData.formats` (`shared/rules/images.yaml`, imported from `images.generated`). The `reencode` switch handles `image/png`, `image/jpeg` and `image/webp`.
- `digestImage(input, mime)`: decodes, resizes to fit within `NODE_IMAGE_MAX_DIMENSION` (`fit: 'inside'`, `withoutEnlargement: true`), then re-encodes into the **same** format it was given. Metadata (EXIF/ICC/XMP) is dropped. The decode/encode round trip also removes payloads hidden in ancillary chunks.
- `thumbnailImage(input)`: decodes, resizes to fit within `NODE_IMAGE_THUMBNAIL_DIMENSION` using the same fit rules, and always outputs WebP.
- `decode` (private): builds `sharp(input, { limitInputPixels })` from `NODE_IMAGE_MAX_INPUT_PIXELS`, then calls `.rotate()` to apply and strip the EXIF orientation.
- `reencode` (private): an exhaustive `switch` over `ReencodableImageMime`.
- Module-level side effects: `sharp.concurrency(1)` and `sharp.cache(false)`.

## Relationships
- `config.ts`: supplies `imageConfig()` (`NODE_IMAGE_MAX_INPUT_PIXELS`, `NODE_IMAGE_MAX_DIMENSION`, `NODE_IMAGE_THUMBNAIL_DIMENSION`).
- `image.worker.ts` and `image-store.ts` sit alongside this file in the adapters. The doc comments say a digest runs in every worker copy, or inline in a web copy when there is no broker.
- `image.test.ts` and `image.worker.test.ts` are the unit tests in the neighbor list.
- `docs/understand/image-processing.md` documents the architecture (referenced by `@see`).
- `package.json` declares the `sharp` dependency.
- `scenarios/tools/generate-seed-images.ts` is a graph neighbor. This file doesn't show how the two are connected.

## Notes
- Config is read inside each function call, not at import time, which matches the other adapters' env-read convention.
- Both functions reject (throw) if the input won't decode or exceeds the pixel cap. The cap is applied at decode, before any resize, to guard against decompression bombs.
- `digestImage` never converts formats. This keeps the on-disk extension, and so the `Content-Type` that `express.static` sends, consistent with the actual bytes.
- Thumbnails are stored under their own key (`/images/thumbs/v1/<stem>.webp`), so the WebP output never conflicts with an original's extension.
- `sharp.concurrency(1)` stops N process copies from each running sharp's own thread pool. `sharp.cache(false)` is set because a one-shot digest gets no benefit from libvips's operation cache.
