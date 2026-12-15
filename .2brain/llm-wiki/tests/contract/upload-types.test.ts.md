---
source: tests/contract/upload-types.test.ts
generated_at: 2026-12-14T15:20:42.603884+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/upload-types.test.ts

## Purpose
A contract test that checks the accepted image upload types declared in the published OpenAPI spec match the generated `ACCEPTED_UPLOAD_TYPES` constant from `@api/upload-types`. According to the file's doc comment, `fileFilter` and the frontend read that constant. The test therefore keeps the spec and the generated list from drifting apart.

## Key elements
- `Spec` (interface): a minimal typing of the parsed spec. It covers only `paths` → verb → `requestBody.content[mediaType].encoding[part].contentType`.
- `uploadEncodings()`: reads and parses `openapi.yaml` with `yaml`. The path is `../../openapi.yaml` resolved from `__dirname`. It walks every path and verb, and for each operation with a `multipart/form-data` body that has an `encoding`, returns `["METHOD /route", encoding.imageUpload?.contentType]`.
- `describe('upload types in the contract')`, with two tests:
  - A parameterized `it.each` over `uploadEncodings()`: `%s accepts exactly the generated list`. It splits the `contentType` string on commas, trims each entry, and expects the result to equal `[...ACCEPTED_UPLOAD_TYPES]`. Order matters.
  - `lists canonical types only`: expects `ACCEPTED_UPLOAD_TYPES` to equal `['image/png', 'image/jpeg', 'image/webp']`.

## Relationships
- Imports `ACCEPTED_UPLOAD_TYPES` from `@api/upload-types`.
- The neighbor `tests/cross-cutting/contract-error-declarations.test.ts` is a related contract-level test. This file does not import it or share code with it, and nothing in this file shows a runtime interaction between the two.

## Notes
- The `it.each` rows come from the spec at collection time. An operation with a multipart `encoding` but no `imageUpload` entry still produces a row with an `undefined` content type, and that row fails. A multipart body with no `encoding` at all is skipped.
- If no operation has a multipart encoding, `it.each` receives an empty table. The doc comment says every multipart body with an `imageUpload` part names the same list, but the file does not check that any such operation exists.
- Updating the allowed types means changing both the spec and the generated constant, and also the hard-coded canonical list in the second test.
