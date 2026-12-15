---
source: scripts/contracts/image-upload-encoding.ts
source_sha256: 7e45ee217b85157c9004127358f7d72fa7a7b0005657399751ec30c855bd7d02
context_sha256: 223d0d07fe386f338028a5403f0540ab3706ee45fd544534c12a57acd56d8b08
generated_at: 2026-12-14T10:18:14.793333+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/image-upload-encoding.ts

## Purpose

Build-time contract step that writes the accepted upload content types onto every multipart request body carrying an `imageUpload` part. The list is declared once at the document root as `x-image-upload-types` and stamped into each body's `encoding.imageUpload.contentType`, so the hand-copied strings can't drift. The list is API surface (clients must know what to send). The byte signatures that verify it stay server-side in `shared/rules/images.yaml`.

## Key elements

- `withImageUploadEncoding` (exported `Step`): reads `x-image-upload-types` from the bundled document, joins the types with `", "` (OAS 3.1's comma-separated form), and sets `media.encoding.imageUpload = { contentType }` on each matching `multipart/form-data` body. Existing `encoding` entries for other parts are preserved. It then deletes the root key so it doesn't appear in the published contract.
- `IMAGE_PART` (`'imageUpload'`): the multipart part name that is matched.
- `isTypeList`: type guard that accepts a non-empty array of non-empty strings.

## Relationships

- `./openapi-document`: supplies the `Step` type and `operationsOf`, which is used to iterate every operation's `requestBody`.
- `./openapi-bundle`: runs this as one step on the bundled document (per the module doc).
- `tests/unit/scripts/contracts/image-upload-encoding.test.ts`: unit test for this step.

## Notes

- Throws if the root lacks a valid `x-image-upload-types` list. That check runs even when no upload route exists.
- Throws if multipart bodies exist but none has an `imageUpload` property. If there are no multipart bodies at all, nothing is stamped and it does not throw.
- A body schema given as a `$ref` is looked up in `components.schemas`, but only for refs starting with `#/components/schemas/`. Only schemas with a direct `properties` map are matched.
- The step mutates the document in place and removes `x-image-upload-types`, so it can only run once per document.
