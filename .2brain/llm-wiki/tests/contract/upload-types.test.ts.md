---
source: tests/contract/upload-types.test.ts
generated_at: 2026-12-19T12:32:01.744075+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/upload-types.test.ts

## Purpose
A contract test that checks the published OpenAPI spec and the generated `ACCEPTED_UPLOAD_TYPES` constant agree on which image upload types are accepted. The constant is what `fileFilter` and the frontend read. The test fails if the spec and the generated list drift apart.

## Key elements
- `Spec` (interface): the part of the OpenAPI document this test reads. It covers `paths` → verb → `requestBody.content[mediaType].encoding[part].contentType`.
- `uploadEncodings()`: reads and parses `openapi.yaml` with `yaml`, resolving the path as `../../openapi.yaml` relative to the test file's directory. For every operation whose `multipart/form-data` body has an `encoding`, it returns a `[ "METHOD /route", encoding.imageUpload?.contentType ]` pair.
- `describe('upload types in the contract')`:
  - A parameterized test (`it.each`) runs per operation. It splits `contentType` on commas, trims each entry, and expects the result to equal `[...ACCEPTED_UPLOAD_TYPES]`, in the same order.
  - `'lists canonical types only'` pins `ACCEPTED_UPLOAD_TYPES` to exactly `['image/png', 'image/jpeg', 'image/webp']`.

## Relationships
- Imports `ACCEPTED_UPLOAD_TYPES` from `@api/upload-types`, the generated list that the spec is compared against.
- Its neighbor, `tests/cross-cutting/contract-error-declarations.test.ts`, is a related contract-level test. Nothing in this file calls it or imports it.

## Notes
- The `it.each` cases are built when the file loads, one per multipart operation. An operation with no multipart `encoding` is skipped silently.
- If an operation has an `encoding` but no `imageUpload` entry, `contentType` is `undefined`. That operation then fails the equality check instead of being skipped.
- If no operation has a multipart encoding, `it.each` gets an empty table, and the parameterized test never runs.
- The comparison is order-sensitive.
