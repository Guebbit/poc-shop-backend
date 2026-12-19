---
source: shared/rules/images.yaml
<<<<<<< HEAD
source_sha256: 987c2599d9738f06199c06ee572ccf7338a6585ca02ccf67c156a6831873d329
context_sha256: 312fba1c1faf7ea317bb56cd4bba43364b3dcb493ebaf7a6cb8bbc54dc40ada4
generated_at: 2026-11-22T02:26:00.409388+00:00
=======
generated_at: 2026-12-19T06:10:40.697705+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# shared/rules/images.yaml

## Purpose
<<<<<<< HEAD
Declares which raster image formats an upload may be, identified by their leading bytes (magic numbers) rather than the client-supplied `Content-Type`. SVG is deliberately excluded because browsers execute it as XML. It is the source of truth for upload image validation.

## Key elements
- `images.thumbnailVersion` (`v1`): a version tag for thumbnails. It is bumped, not overwritten, when thumbnail quality settings change, because thumbnail URLs are `immutable, 1y`.
- `images.formats`: the list of accepted formats. Each entry has these fields:
  - `mime`: the canonical content type.
  - `offset` / `bytes`: the byte sequence that must appear at that offset.
  - `alsoRequires`: extra offset/bytes markers that must also match.
  - `aliases`: other `Content-Type` spellings clients send.
  - `extension`: the extension the file is stored under. It is never taken from the client's filename.
  - `reencodable`: marks formats the digest job can re-encode.
- Formats defined:
  - PNG: 8-byte signature at offset 0. The trailing bytes catch transfers that mangled line endings.
  - JPEG: `ff d8 ff` at offset 0, stored as `jpg`, with alias `image/jpg`.
  - WebP: `WEBP` at offset 8, plus `RIFF` at offset 0 via `alsoRequires`.
  - All three are `reencodable: true`.

## Relationships
`shared/rules/defaults.yaml` is listed as a graph neighbor, but this file contains no reference to it, so no direct interaction is visible here.

## Notes
- Not read at boot. Per the file's header comment, `npm run regenerate` generates a TypeScript file from it, so edits take effect only after regenerating.
- WebP needs both markers because `RIFF` alone or `WEBP` alone also matches other containers.
- JPEG matches only the SOI marker plus one byte of the next marker, since the bytes that follow vary by encoder.
- `image/jpg` is not an IANA type but is accepted as an alias because enough clients send it.
=======
Declares which raster image formats an upload may be, identified by their leading bytes (magic numbers) rather than the client-supplied `Content-Type`, which is whatever the client wrote. Only raster formats are listed; SVG is excluded because it is XML that browsers execute.

## Key elements
- `images.thumbnailVersion` (`v1`): a version label for thumbnails. It is bumped, not overwritten in place, when thumbnail quality settings change, because every thumbnail URL is served `immutable, 1y`.
- `images.formats`: the list of accepted formats. Each entry has:
  - `mime`: the canonical MIME type.
  - `aliases` (optional): other `Content-Type` spellings clients send.
  - `offset` and `bytes`: the byte signature that must appear at that offset.
  - `alsoRequires` (optional): extra offset/bytes markers that must also match.
  - `extension`: the extension the file is stored under. It is never taken from the client's filename.
  - `reencodable`: marks a format the digest job can re-encode.
- Defined formats:
  - `image/png`: 8-byte signature at offset 0. The trailing bytes catch transfers that mangled line endings. Extension `png`.
  - `image/jpeg`: alias `image/jpg`. Matches `FF D8 FF` (SOI plus the first byte of the next marker) at offset 0. Extension `jpg`.
  - `image/webp`: `WEBP` at offset 8, plus `RIFF` at offset 0 via `alsoRequires`. Extension `webp`.
- All three formats are `reencodable: true`.

## Relationships
- `shared/contracts/asyncapi.workers.yaml` is a graph neighbor. The `reencodable` flag refers to the digest job, which is a worker, so the two files likely cover related worker/image handling. The content here does not show the exact link.

## Notes
- Per the header comment, the file is not read at boot. `npm run regenerate` writes `src/infrastructure/adapters/images.generated.ts` from it, so edit this YAML and re-run that command rather than editing the generated file.
- WebP needs both markers. `RIFF` at 0 or `WEBP` at 8 alone also matches other containers.
- `image/jpg` is not an IANA type, but it is accepted as an alias because enough clients send it.
- Bytes are written as hex literals in YAML lists.
>>>>>>> core
