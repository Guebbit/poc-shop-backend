---
source: src/infrastructure/persistence/search.ts
source_sha256: 86187035b140c392dc5ee6835706ff0b39b11f82e27022c1b487c65db6021874
context_sha256: 20df77a2db8db0e3a1beeb47a52383416afda8e2dd016463f42f58ad4ae7654a
generated_at: 2026-12-19T11:04:50.257373+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/search.ts

## Purpose
Shared pagination, text-search and sort helpers for the persistence layer. Services and repositories use it so filter and paging conventions live in one place instead of being repeated in each module. It covers pagination normalization, safe regex search patterns, and whitelisted, stable sorting for Mongo/Mongoose queries.

## Key elements
- **`PaginationInput` / `PaginationResult` / `PaginatedMeta`**: types for raw request page values (`unknown`), normalized `{page, pageSize, skip}`, and response meta `{page, pageSize, totalItems, totalPages}`.
- **`MAX_CONFIGURED_PAGE_SIZE`** (100): ceiling applied to the deployment-configured default page size. It's exported so `readAll` callers can use the same page size.
- **`normalizePagination(input)`**: defaults the page to 1 and coerces non-numeric values. An explicit `pageSize` wins. Otherwise it uses `min(100, NODE_SETTINGS_PAGINATION_PAGE_SIZE)` from `persistenceConfig()`. It computes `skip`.
- **`buildPaginatedMeta(pagination, totalItems)`**: builds the meta, with `totalPages = ceil(totalItems / pageSize)`.
- **`readAll(fetchPage, pageSize)`**: fetches pages sequentially from page 1 until a page returns fewer than `pageSize` items, then returns all items. Intended for complete exports such as personal-data exports.
- **`escapeRegex(value)`**: escapes regex metacharacters so user text matches literally.
- **`toSearchPattern(value)`**: accepts only strings and numbers, strips C0 control characters and DEL, and trims. It escapes the result, or returns `undefined` if nothing is left.
- **`addTextFilter(where, text, fields)`**: sets `where.$or` to a case-insensitive `$regex` across several fields.
- **`addRegexFilter(where, field, value)`**: sets a case-insensitive `$regex` on one field.
- **`DEFAULT_SORT`**: `{ createdAt: -1, _id: -1 }`.
- **`withTiebreaker(sort)`**: appends `_id: -1` unless the sort already names `_id`.
- **`SORT_COLLATION`**: `{ locale: 'en', strength: 2 }`, a case-insensitive collation.
- **`SortSchema`** and **`sortCollation(schema, sort)`**: return `SORT_COLLATION` only if some sorted path is a free-text string (a `String` with no enum). Otherwise they return `undefined`.
- **`resolveSort(tokens, sortable)`**: turns validated sort tokens (`-` prefix means descending) into a Mongo sort through a wire-field-to-path whitelist. It drops unknown or non-string tokens, keeps the first mention of a field, and closes the sort with `_id`. It returns `undefined` if no token survives.
- The file continues past these exports, starting with a helper that applies `resolveSort` to a whole filter bag.

## Relationships
- **`config.ts`**: `normalizePagination` reads `persistenceConfig().NODE_SETTINGS_PAGINATION_PAGE_SIZE` from it.
- The other neighbors are listed as related through the dependency graph. The visible code doesn't show how each uses this file. The module-level docs say that services share these helpers, and that `readAll` serves personal-data export. Check the individual services and repositories (orders, notes, audit-logs, inventory, locales, delivery, api-keys) for exact usage.

## Notes
- Out-of-range page sizes from callers are not clamped here. They are rejected earlier with a 422 by `@infrastructure/http/schemas`, per `openapi.yaml`. This file only guards against structurally invalid values (page below 1, `NaN`).
- `MAX_CONFIGURED_PAGE_SIZE` deliberately repeats `PageSize.maximum` from `openapi.yaml` instead of importing it. The env var never passes through request validation.
- `toSearchPattern` returns `undefined` rather than an empty pattern because `$regex: ''` matches every document. Stripping NUL matters because it makes MongoDB reject the pattern, which would surface as a 500 on a public endpoint.
- Any query that uses `skip` needs a total sort order. Use `withTiebreaker` or `resolveSort`, which add `_id`. Otherwise tied documents can repeat or vanish across pages.
- `readAll` assumes every `fetchPage` call requests the same fixed `pageSize`. A short page is treated as the last one.
- A collation applies to the whole query, filters included. Use the same `sortCollation` result for both the page query and the count query. It is applied only when a free-text path is sorted.
