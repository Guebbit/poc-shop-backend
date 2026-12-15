---
source: tests/unit/scripts/contracts/image-upload-encoding.test.ts
source_sha256: 8825178371d2cd541e201c1a716a8d15ef17973ae8b6786ef1ba4792240b1841
context_sha256: ae3f74a3b6b5b90867454c0d2b9dc400bc1b289f1b54b792a67ee4cd8cbb4fdb
generated_at: 2026-12-14T16:40:04.608429+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/image-upload-encoding.test.ts

## Purpose

Unit tests for `withImageUploadEncoding`, the post-bundle step that reads the root-level `x-image-upload-types` list, writes it as a comma-separated `contentType` encoding onto every multipart body carrying an `imageUpload` part, and then removes the root key. The tests use a minimal bundled document, since they check which bodies get stamped and what the step rejects, not real operations.

## Key elements

- `TYPES`: the happy-path root declaration (`image/png`, `image/webp`).
- `bundle(root)`: builds a stub `OpenApiDocument` with three multipart routes:
  - `/refs` (POST): schema is a `$ref` to `WithImage`, which has an `imageUpload` property.
  - `/inline` (PUT): inline schema with an `imageUpload` property.
  - `/plain` (POST): `$ref` to `WithoutImage`, which has no `imageUpload`.
- `stamped(document)`: runs the step in place and returns the document.
- `encodingOf(result, route, method)`: reads `encoding` from an operation's `multipart/form-data` body.
- Test cases:
  - Stamps `{ imageUpload: { contentType: 'image/png, image/webp' } }` for both the `$ref` and inline bodies.
  - Leaves the plain body with no encoding.
  - Removes `x-image-upload-types` from the result.
  - Throws an error mentioning `x-image-upload-types` when the root list is absent, empty, or contains non-strings (`it.each`).
  - Throws `no multipart body` when multipart bodies exist but none carry an upload part.
  - Accepts a document with no multipart bodies at all (a build with no upload route) and still drops the key.

## Relationships

- Imports and exercises `withImageUploadEncoding` from `scripts/contracts/image-upload-encoding.ts`.
- Imports the `OpenApiDocument` type from `scripts/contracts/openapi-document.ts` to type the stub documents and the helper results.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to build partial documents as `OpenApiDocument`.
- `src/modules/orders/services/retention.ts` and `src/modules/returns/services/proof.ts` are not imported or referenced in this file.

## Notes

- The "no upload part" error applies only when multipart bodies exist and none has an `imageUpload` part. An empty `paths` object is accepted.
- The step mutates the document in place, so tests inspect the same object they passed in. The refusal cases call `withImageUploadEncoding` directly and expect a throw.
- Both `$ref`-resolved and inline schemas are checked for an `imageUpload` property when deciding whether to stamp.
