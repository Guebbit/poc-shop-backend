---
source: shared/rules/defaults.yaml
source_sha256: 691cf5262ab61b23a3a34700627f01840a5600e8e0b215541325c4469051d6ed
context_sha256: 48dfc4ec336fa88aefd2465ff76668715f330a0320fe9c9ab3d31db6b1b6e67b
generated_at: 2026-12-19T10:50:32.617232+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/defaults.yaml

## Purpose
Holds the plain-number defaults that both backends start from. Each value has an environment variable that overrides it, and the number in this file is what an unset variable means. The file is not read at boot. `npm run regenerate` generates a TypeScript defaults file from it, as the file's header comment describes.

## Key elements
All values sit under a top-level `defaults:` key. The environment variable that overrides each one is in parentheses.

- `responseCache.devTtlMaxSeconds`: 30. The longest TTL a development run may ask for, in seconds (`NODE_REDIS_CACHE_DEV_TTL_MAX`).
- `responseCache.maxBytes`: 262144 (256 KiB). The largest body the cache stores (`NODE_REDIS_CACHE_MAX_BYTES`).
- `idempotency.retentionHours`: 24. How many hours a stored response can be replayed (`NODE_IDEMPOTENCY_RETENTION_HOURS`).
- `pagination.pageSize`: 10. Rows per page when the caller gives no limit (`NODE_SETTINGS_PAGINATION_PAGE_SIZE`).
- `images.maxInputPixels`: 50000000. The most pixels a decoder may open, which acts as a decompression-bomb cap (`NODE_IMAGE_MAX_INPUT_PIXELS`).
- `images.maxDimension`: 2048. The longest side of a stored original (`NODE_IMAGE_MAX_DIMENSION`).
- `images.thumbnailDimension`: 320. The longest side of a thumbnail (`NODE_IMAGE_THUMBNAIL_DIMENSION`).
- `images.quarantineRetentionHours`: 24. Hours a quarantined upload is left alone before it counts as abandoned (`NODE_QUARANTINE_RETENTION_HOURS`).
- `uploads.maxBytes`: 5242880 (5 MiB). The largest accepted upload body (`NODE_MAX_UPLOAD_BYTES`).

## Relationships
- `shared/rules/images.yaml` is a neighboring rules file. The `images.*` defaults here are about image handling. The content shown does not say how the two files reference each other.
- `shared/rules/vat.yaml` is a neighboring rules file. Nothing in this file refers to it.

## Notes
- Editing this file changes nothing at runtime until `npm run regenerate` is run. Don't edit the generated output by hand.
- The file holds only defaults. An environment variable that is set overrides the value here.
- Size limits are written in raw bytes, and the comments give the human-readable size (256 KiB, 5 MiB).
