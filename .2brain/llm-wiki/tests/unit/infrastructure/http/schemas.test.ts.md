---
source: tests/unit/infrastructure/http/schemas.test.ts
source_sha256: 5a48d06ba10c395b5960b5bf9f56da3d818f313d62ab8b51b84da8ef598ecd37
context_sha256: bcdd4d2f49f27d51e209426089b876d99fc3a9faef99c1171c6e20b06e19e669
generated_at: 2026-12-14T16:25:22.341903+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/schemas.test.ts

## Purpose
Unit tests for the shared HTTP contract scalars in `@infrastructure/http/schemas`. These schemas exist so that every endpoint answers the same question the same way: for example, `?hardDelete=false` must not be read as "present, therefore delete", and an out-of-range `pageSize` must fail identically everywhere rather than being 422 on one endpoint and clamped on another.

## Key elements
- **`hardDeleteSchema` tests**
  - Accept real booleans and return them unchanged.
  - A decoded `false` stays `false`.
  - `undefined`, `''` and `null` parse to `false` (soft delete).
  - Uninterpretable values (`'maybe'`, `'not-a-boolean'`, `1`, `{}`) are rejected rather than becoming the destructive option.
- **`optionalBooleanSchema` tests**
  - Decode `'true'`, `'yes'`, `'1'` and `'on'` to `true`.
  - Decode `'false'`, `'no'`, `'0'` and `'off'` to `false`.
  - `undefined`, `''` and `null` parse to `undefined`.
  - An unrecognised word such as `'garbage'` fails parsing.
- **`pageSchema` / `pageSizeSchema` tests**
  - Coerce query-string text (`'3'` becomes `3`, `'25'` becomes `25`).
  - Leave absent values `undefined`.
  - Reject `0`, `-1`, `'abc'` and fractional pages (`1.5`).
  - `pageSizeSchema` accepts `100` and rejects `101`.
- **`paginationSchema` tests**
  - Parse `{ page, pageSize }` together into numbers.
  - On failure, the first issue's `path` identifies the offending field (`['pageSize']`).

## Relationships
- Imports `hardDeleteSchema`, `optionalBooleanSchema`, `pageSchema`, `pageSizeSchema` and `paginationSchema` from `src/infrastructure/http/schemas.ts`, the only module under test.

## Notes
- `hardDeleteSchema` expects already-decoded input (the comments say `readInput` decodes URL string spellings beforehand), so it is tested with booleans, not `'true'`/`'false'` strings. `optionalBooleanSchema`, by contrast, decodes the string vocabulary itself.
- Absent pagination values are deliberately left `undefined` here. Per the comments, `normalizePagination` is the single authority on defaults.
- The `pageSize` maximum of 100 is described in the comments as matching the `maximum: 100` declared in `openapi.yaml`.
