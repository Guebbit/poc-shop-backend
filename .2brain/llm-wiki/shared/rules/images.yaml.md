---
source: shared/rules/images.yaml
generated_at: 2026-12-19T10:50:58.433446+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/images.yaml

## Purpose
Declares which raster image formats an upload may be, identified by their leading bytes (magic numbers) rather than the client-supplied `Content-Type`. SVG is deliberately excluded because browsers execute it as XML.

## Key elements
- `images.thumbnailVersion` (`v1`): version tag for thumbnails. It is bumped instead of overwriting, because every thumbnail URL is served `immutable, 1y`.
- `images.formats`: list of accepted formats. Each entry has these fields:
  - `mime`: canonical MIME type.
  - `aliases`: other `Content-Type` spellings clients send (only on JPEG, for `image/jpg`).
  - `offset` and `bytes`: the byte sequence that must appear at that offset.
  - `alsoRequires`: extra offset/bytes markers that must also match.
  - `extension`: the extension the file is stored under, never the client's filename.
  - `reencodable`: marks formats the digest job can re-encode.
- Defined formats:
  - PNG: 8-byte signature at offset 0. The trailing `\r\n\x1a\n` bytes catch transfers that mangled line endings.
  - JPEG (stored as `jpg`): `FF D8 FF` at offset 0.
  - WebP: `WEBP` at offset 8, plus `RIFF` at offset 0 via `alsoRequires`.
  - All three are `reencodable: true`.

## Relationships
- `shared/rules/defaults.yaml` is a neighbor in the dependency graph. This file's content shows no direct reference to it.

## Notes
- The file is not read at boot. `npm run regenerate` writes `src/infrastructure/adapters/images.generated.ts` from it, so edit this YAML and then regenerate rather than hand-editing the generated TypeScript.
- WebP needs both markers, because `RIFF` alone or `WEBP` alone also matches other containers.
- `image/jpg` is not an IANA type but is accepted as an alias because enough clients send it.
- Changing thumbnail quality settings means bumping `thumbnailVersion`, for example to `v2`, not editing `v1`.
