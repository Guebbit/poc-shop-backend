---
source: src/infrastructure/adapters/image.ts
source_sha256: ceca05e9c79264a999377ba524371255765e3c6d48b41343795dee596a54f37c
context_sha256: b91d18336a01514730c36196d1daa5695c616abe47bc361ba13391dfd3bbbdd2
generated_at: 2026-12-14T10:48:36.057008+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/image.ts

## Purpose
A thin wrapper around `sharp` that provides two pure Buffer-to-Buffer image transforms: `digestImage` and `thumbnailImage`. Both share one decode step. All sharp-specific code is kept in this file, so replacing the library means rewriting these functions rather than searching the whole codebase.

## Key elements
- `ReencodableImageMime` is a type derived from the `reencodable: true` entries in `imageRuleData.formats` (generated from `shared/rules/images.yaml`). In practice this is PNG, JPEG and WebP.
- `sharp.concurrency(1)` and `sharp.cache(false)` run at module load. They limit libvips to one thread per process and disable its operation cache.
- `decode(input)` is an internal helper. It calls `sharp` with `limitInputPixels` set from `imageConfig().NODE_IMAGE_MAX_INPUT_PIXELS`, then calls `.rotate()` to bake the EXIF orientation into the pixels before metadata is stripped.
- `reencode(pipeline, mime)` is an internal helper. It uses a `switch` over the `ReencodableImageMime` union to call `.png()`, `.jpeg()` or `.webp()`. Adding a format without a matching case causes a compile error.
- `digestImage(input, mime)` decodes, resizes to fit inside `NODE_IMAGE_MAX_DIMENSION` (`fit: 'inside'`, `withoutEnlargement: true`), and re-encodes into the same format. The output has no EXIF/ICC/XMP metadata. It rejects if the input is undecodable or exceeds the pixel limit.
- `thumbnailImage(input)` decodes, resizes to fit inside `NODE_IMAGE_THUMBNAIL_DIMENSION`, and always outputs WebP.

## Relationships
- `config.ts` supplies `imageConfig()`, which provides the three `NODE_IMAGE_*` limits. These are read at call time.
- `image.worker.ts`, `image-store.ts` and `upload.ts` sit in the same upload and digest pipeline. The file's own comments say a digest runs in every worker copy, or inline in a web copy when there is no broker. The input is a quarantined upload, and the output is promoted to the public store.
- `generate-seed-images.ts` is listed as a graph neighbor.
- `package.json` declares the `sharp` dependency.
- Tests are in `tests/unit/infrastructure/adapters/image.test.ts` and `image.worker.test.ts`.
- Docs: `docs/understand/defences/files-and-uploads.md`.

## Notes
- `digestImage` never converts formats. The extension on disk determines the `Content-Type` that `express.static` sends, so changing the format would create a mismatch.
- Thumbnails are stored at their own key (`/images/thumbs/v1/<stem>.webp`), so they are always WebP.
- Re-encoding is a defence in addition to the magic-byte check. A payload hidden in an ancillary PNG chunk does not survive the decode/encode round trip.
- The explicit pixel cap guards against decompression bombs. A small PNG can decode to gigabytes of raw pixels, and sharp's default limit is 268 megapixels.
- Smaller images are never enlarged.
