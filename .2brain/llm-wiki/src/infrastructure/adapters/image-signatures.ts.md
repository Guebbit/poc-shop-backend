---
source: src/infrastructure/adapters/image-signatures.ts
source_sha256: b8e9e3462abca52c11675fad5eebe59a83de13a82d192d017640f4082e023688
context_sha256: 5f6667d637005f8c0580a2176678482b148db6c6176c19558a6adfe395b6fc45
generated_at: 2026-12-19T10:54:56.301220+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/image-signatures.ts

## Purpose
Identifies uploaded images by their leading bytes instead of trusting the client's spoofable `Content-Type` or filename. It decides the real MIME type and the storage extension, so later consumers can't be fed spoofed content. Those consumers include static servers that label files by extension, SVGs carrying script, and decoders. It is a small hand-audited signature table, not a dependency such as `file-type`.

## Key elements
- `ImageFormat` (internal interface): one format's `mime`, optional `aliases`, `offset`, `bytes`, `extension`, and optional `alsoRequires` markers. WebP uses this for `RIFF` at 0 plus `WEBP` at 8.
- `SUPPORTED_IMAGE_FORMATS` (internal): the signature table, taken from `imageRuleData.formats` in `./images.generated`. The source data is `shared/rules/images.yaml`. It covers raster formats only, with no SVG.
- `SIGNATURES_COVER_CONTRACT`: a compile-time `SameMembers<AcceptedUploadType, SignedType>` assertion. `tsc` fails if the signature table and the contract list (`@api/upload-types`) differ in either direction.
- `ACCEPTED_UPLOAD_MIMETYPES`: a `ReadonlySet<string>` of the contract's `ACCEPTED_UPLOAD_TYPES` plus the table's aliases, such as `image/jpg`.
- `identifyImage(header: Buffer)`: returns the MIME type of the first format whose marker, and any `alsoRequires` markers, match the header. Returns `undefined` if none match. A short buffer matches nothing.
- `identifyImageFile(filePath)`: opens the file and reads only the first `HEADER_LENGTH` bytes, then calls `identifyImage`. Any error returns `undefined`, and the handle is always closed.
- `extensionForImage(mime)`: returns the storage extension for an identified MIME type, or `undefined` if unrecognised.
- `normaliseDeclaredImageMime(declared)`: maps a declared alias to its canonical MIME type and passes other values through unchanged. `undefined` stays `undefined`.
- `HEADER_LENGTH`, `CANONICAL_MIME_BY_ALIAS`, `hasMarker` (internal helpers): `HEADER_LENGTH` is derived from the longest offset plus length, and the alias map is built once.

## Relationships
- Imports `ACCEPTED_UPLOAD_TYPES` and `AcceptedUploadType` from `@api/upload-types`. That contract decides which types the API accepts. This file only says how to recognise them.
- Imports `SameMembers` from `@types`. The helper is defined in `src/types/same-members.ts` and exposed through `src/types/index.ts`.
- Its neighbours `src/infrastructure/adapters/image.worker.ts` and `src/infrastructure/http/middlewares/upload.ts` sit on the upload and image-processing path. This is where the sniffing, extension and declared-MIME helpers would be used. The file's content doesn't show how they call it.
- `scripts/contracts/asyncapi-bundles.ts` is a graph neighbour, but the file's content shows no direct interaction with it.
- Covered by `tests/unit/infrastructure/adapters/image-signatures.test.ts`. `tests/unit/infrastructure/adapters/image.worker.test.ts` is also linked.

## Notes
- The extension comes from the sniffed type, never from `originalname`. Valid PNG bytes stored as `.html` would otherwise be served as `text/html`, which is stored XSS.
- `identifyImageFile` deliberately does not distinguish a missing file from a non-image. Callers reject both the same way.
- To add a format, edit the YAML rule data, not this file. The contract list must change with it, or `SIGNATURES_COVER_CONTRACT` will fail type-checking.
