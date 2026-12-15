---
source: src/infrastructure/http/schemas.ts
source_sha256: b74b2e759be6ea5cad02eb260757e7dfd8461b82ae145d374a3201a616591ff1
context_sha256: 842b165321ce064eb40a13c998d7d7487a5f4c907a199144c42304b908b6c8d6
generated_at: 2026-12-14T11:05:44.262865+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/schemas.ts

## Purpose
Shared Zod schemas for contract scalars that more than one endpoint accepts (pagination, hard-delete flag, locale, booleans, trimmed text). `readInput` decodes a transport but does not validate, so this file validates these scalars once instead of per controller. Bounds are declared here rather than imported from the orval-generated client. `tests/cross-cutting/contract-scalars.test.ts` checks they match the generated constants.

## Key elements
- `blankToUndefined(value)`: maps `''`, `null` and `undefined` to `undefined`, so an untouched form field counts as absent rather than causing a 422.
- `trimmedInto(field)`: trims a string, then pipes it into a generated field schema. Whitespace-only input then fails the contract's `minLength: 1`, and no bounds are restated.
- `wellFormedLocale(field)`: refines a generated `Locale` field with `isWellFormedLocale` (BCP 47 grammar). Absent or `null` values pass, so it works on optional and nullable fields.
- `hardDeleteSchema`: boolean that defaults to `false` (soft delete). Blank input counts as absent.
- `pageSchema`: coerced integer, 1 to 10,000, optional.
- `pageSizeSchema`: coerced integer, 1 to 100, optional.
- `paginationSchema`: strict object of `{ page, pageSize }`. Unknown keys fail with a 422.
- `optionalBooleanSchema`: decodes string spellings via `parseFormBoolean`, then validates as an optional boolean with no default.
- Module-private constants: `PAGE_SIZE_MAX` (100), `PAGE_MAX` (10,000), `HARD_DELETE_DEFAULT` (`false`).

## Relationships
- Imports `parseFormBoolean` from `src/infrastructure/http/request.ts` for `optionalBooleanSchema`.
- Imports `isWellFormedLocale` from `@infrastructure/i18n` for `wellFormedLocale`. The neighbor `src/infrastructure/i18n/locale-tag.ts` belongs to that locale area.
- Used by the module controllers and services in the neighbor list, which presumably cover pagination, filters, locale and tag fields, and boolean flags. Examples are the inventory, audit-logs, delivery, api-keys and locales list endpoints, `update-account.ts`, and `signup.ts`.
- `src/infrastructure/surfaces/create-delete-controller.ts` is the likely consumer of `hardDeleteSchema`.

## Notes
- `'false'` is truthy, so the boolean schemas read the value rather than its presence. Unrecognised values fail with a 422 and are not guessed.
- `pageSchema` and `pageSizeSchema` stay undefined when absent. `normalizePagination` (`@infrastructure/persistence/search`) owns the defaults.
- `PAGE_MAX × PAGE_SIZE_MAX` caps the deepest Mongo `skip` at 1,000,000 documents.
- The bounds are duplicated on purpose. Importing the orval constants would put a domain's name in `infrastructure`, and orval flattens each shared component into about forty per-operation constants.
