---
source: tests/contract/upload-types.test.ts
generated_at: 2026-12-15T06:37:05.291871+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/upload-types.test.ts

## Purpose
A contract test that checks the published OpenAPI spec and the generated `ACCEPTED_UPLOAD_TYPES` constant agree on which image upload types are accepted. Every multipart body with an `imageUpload` part must declare the same list in `encoding.imageUpload.contentType`. That list is also what `fileFilter` and the frontend read through `ACCEPTED_UPLOAD_TYPES`.

## Key elements
- `Spec` (interface): the minimal slice of the OpenAPI document the test reads. It covers `paths` → verb → `requestBody.content[mediaType].encoding[part].contentType`.
- `uploadEncodings()`: reads and parses the OpenAPI YAML with `yaml`. The path is resolved as `../../openapi.yaml` relative to the test file's directory. It walks every path and method, and for each operation with a `multipart/form-data` encoding it returns `["METHOD /route", imageUpload.contentType]`. Operations without a multipart encoding are skipped.
- `describe('upload types in the contract')` has two tests:
  - A parameterized `it.each` test, `'%s accepts exactly the generated list'`, run once per upload operation. It splits `contentType` on commas, trims each entry, and expects the result to equal `[...ACCEPTED_UPLOAD_TYPES]`.
  - `'lists canonical types only'` expects `ACCEPTED_UPLOAD_TYPES` to equal `['image/png', 'image/jpeg', 'image/webp']`.

## Relationships
- Imports `ACCEPTED_UPLOAD_TYPES` from `@api/upload-types`, the generated list under test.
- `tests/cross-cutting/contract-error-declarations.test.ts` is a graph neighbor and also checks the published contract, but from the cross-cutting side. This file covers the upload-type declarations. The provided content shows no direct code dependency between the two.

## Notes
- A multipart operation that has an `encoding` but no `imageUpload` entry gets `contentType` of `undefined`. Its test fails, because `undefined?.split(...)` is not equal to the list.
- Multipart operations with no `encoding` at all are not tested.
- The second test hard-codes the exact list and its order, so adding or reordering types needs an update here as well as in the contract.
- `it.each` is evaluated at collection time, so the YAML is read and parsed when the file loads.
