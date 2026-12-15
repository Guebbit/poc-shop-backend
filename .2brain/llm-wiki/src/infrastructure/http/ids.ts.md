---
source: src/infrastructure/http/ids.ts
source_sha256: 6b1a9e97be2fbc79e1a9c0bbe91994c961afcca052989328a86577a3cbe4eaf8
context_sha256: b888e4fb438765eca4726c6856f21cacdf3bd3e18ed06e5523f578de00fe3aa5
generated_at: 2026-12-14T10:57:25.045425+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/ids.ts

## Purpose
Gives a malformed id one answer per position in a request. A malformed id in the URL path gets a 404, the same as a well-formed unknown id. A malformed id in a body field or query filter gets a 422 `VALIDATION_ERROR` with `details.field` set to the field. Well-formed ids are always returned in their stored, lower-case spelling. "Malformed" means not 24 hex characters, which is stricter than the contract's looser shared `Id`.

## Key elements
- `CONTRACT_ID_PATTERN` (`'^[0-9A-Za-z_-]+$'`): the contract's shared `Id` regex as the generated Zod schemas carry it. It is used to recognise id fields in a schema. The file's comment says `tests/cross-cutting/contract-scalars.test.ts` checks it against `openapi.yaml`.
- `RequiredId` (interface): describes the id to read.
  - `notFound` is an i18n key, a function returning translated copy or a coded `ResponseErrorItem`, or `null` for a bare 404 envelope.
  - `name` is the param or field name. Default `id`.
  - `surface` is the `readInput` precedence rule. Default `path`.
- `requireId(request, response, { notFound, name, surface })`: reads one id via `readInput` and returns it in stored spelling. If it is not an ObjectId string, it sends the refusal and returns `undefined`. The refusal is a 404 when `request.params` holds `name` (using the module's not-found copy), and a 422 field error otherwise.
- `withStoredIds(schema, data)`: returns a copy of parsed body or query data with every schema-declared id passed through `toStoredId`. Text outside id paths is untouched, and the request's own objects are never mutated.
- `malformedIdIssues(schema, input, flagged?)`: returns one 422 item per id field in raw input that is a string but not an ObjectId. Fields already in `flagged` are skipped, and non-string values are left to the schema's own findings.
- Internal schema walk: `collectIdPaths` walks a Zod 4 schema through `_zod.def`. It handles `string`, `object`, `array` (path segment `'*'`), the transparent wrappers (`optional`, `nullable`, `default`, `prefault`, `nonoptional`, `readonly`), `pipe`, `union` and `intersection`. A string is an id when it carries a `string_format` check whose pattern source equals `CONTRACT_ID_PATTERN`. `idPathsOf` caches the paths per schema in a `WeakMap`. `carriedAt` and `storedAt` apply those paths to concrete input.
- `fieldIdIssue`: builds the 422 item. It uses `validation.required` when the value is `undefined` and `validation.invalid-format` otherwise, with a translated attribute name.

## Relationships
- Uses `@infrastructure/http/request` (`readInput`, `RequestSurface`) to read the id from the declared surface.
- Uses `@infrastructure/http/response` (`rejectResponse`, `fieldError`, `ResponseErrorItem`) to send the 404 or 422.
- Uses `@infrastructure/http/validation-messages` (`attributeOf`) to name the field in messages.
- Uses `@infrastructure/i18n` (`t`) for translated copy.
- Uses `@infrastructure/object-guards` (`isPlainObject`) when walking input.
- Uses `@infrastructure/persistence/create-repository` (`isObjectIdString`, `toStoredId`), so the id format and stored spelling are defined by the persistence layer.
- The surface controller factories (`create-delete-controller`, `create-item-controller`, `create-restore-controller`, `create-update-controller`) and module controllers such as `delete-session`, `get-session` and `delete-address` are graph neighbors. Their calls are not visible in this file, but `requireId`, `withStoredIds` and `malformedIdIssues` are its exported API for them.

## Notes
- A value can pass the contract's `Id` schema and still be refused here, because the contract `Id` is storage-neutral and this backend requires 24 hex characters.
- Whether the id is in the path is decided by `Object.hasOwn(request.params, name)`, not by the `surface` option.
- `malformedIdIssues` expects raw input from before the schema transformed it, and `withStoredIds` expects data parsed with the same schema.
- The Zod walk depends on Zod 4 internals (`_zod.def`). If a schema is not recognised, it yields no id paths.
