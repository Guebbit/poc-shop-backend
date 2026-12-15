---
source: src/infrastructure/adapters/image-signatures.ts
source_sha256: b8e9e3462abca52c11675fad5eebe59a83de13a82d192d017640f4082e023688
context_sha256: 2940dddae2fe458a5fec6fbe10f6ab799e20c51ad7ae273a181b40d14e033528
generated_at: 2026-12-14T10:47:57.192107+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/image-signatures.ts

## Purpose
Content-based image identification for uploads. A client's `Content-Type` is spoofable, so the real type is decided by a file's leading bytes (magic numbers). This guards against things that read the file later, such as a static server labelling by extension, SVG carrying script, or a decoder fed hostile input. It is deliberately a small audited table rather than a dependency like `file-type`.

## Key elements
- `ImageFormat` (internal interface): one format's MIME type, optional `aliases`, signature `offset` and `bytes`, storage `extension`, and optional `alsoRequires` extra markers (e.g. WebP needs `RIFF` at 0 as well as `WEBP` at 8).
- `SUPPORTED_IMAGE_FORMATS`: the signature table, taken from `imageRuleData.formats` (generated into `./images.generated` from `shared/rules/images.yaml`). Raster formats only; SVG is excluded on purpose.
- `SIGNATURES_COVER_CONTRACT`: a compile-time-only `SameMembers<AcceptedUploadType, SignedType>` assertion. `tsc` fails if the contract's accepted types and the signature table's types diverge in either direction.
- `ACCEPTED_UPLOAD_MIMETYPES`: a `ReadonlySet` of the contract's `ACCEPTED_UPLOAD_TYPES` plus every alias from the table (such as `image/jpg`).
- `identifyImage(header: Buffer)`: returns the MIME type whose primary and `alsoRequires` markers all match the buffer, or `undefined`. A short buffer matches nothing.
- `identifyImageFile(filePath)`: async. Reads only the first `HEADER_LENGTH` bytes through a file handle and calls `identifyImage`. It returns `undefined` for an unrecognised or unreadable file, and always closes the handle.
- `extensionForImage(mime)`: maps an identified MIME type to the extension it is stored under, or `undefined`.
- `normaliseDeclaredImageMime(declared)`: folds an alias into its canonical MIME type, so declared and sniffed types can be compared. Unknown values pass through unchanged.
- `HEADER_LENGTH`, `hasMarker`, `CANONICAL_MIME_BY_ALIAS` (internal): the bytes to read (the maximum marker offset plus length), the byte matcher, and the alias lookup.

## Relationships
- Imports `ACCEPTED_UPLOAD_TYPES` and `AcceptedUploadType` from `@api/upload-types`, and `SameMembers` from `@types`. `SameMembers` is presumably defined in `src/types/same-members.ts` and re-exported through `src/types/index.ts`.
- Used by `upload.ts` (upload middleware) and `image.worker.ts`, and covered by `image-signatures.test.ts` and `image.worker.test.ts`. The exact calls are not visible in this file.
- `docs/understand/defences/files-and-uploads.md` documents the upload defences this module supports.
- `scripts/contracts/asyncapi-bundles.ts` is a graph neighbour. This file does not show how the two interact.

## Notes
- The stored extension comes from the sniffed type, never the client's filename. A valid PNG stored as `.html` would be served as `text/html`, which is stored XSS.
- Only the header is read, so a large upload cannot be used to exhaust memory during validation.
- Read errors are deliberately swallowed and return `undefined`. Callers reject either way, so a missing file and a non-image look the same. An ESLint disable covers the `try/catch`.
- Changing the accepted types requires updating both the contract list and `shared/rules/images.yaml`, or type-checking fails.
- `image/jpg` is accepted as a declared alias but is not part of the API contract.
