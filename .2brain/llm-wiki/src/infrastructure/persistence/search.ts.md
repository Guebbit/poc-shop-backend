---
source: src/infrastructure/persistence/search.ts
source_sha256: 86187035b140c392dc5ee6835706ff0b39b11f82e27022c1b487c65db6021874
context_sha256: 8f7536a22c096852dfd6af85b7059fc70f9ef790e520ead49fa3c2ecf3f96c47
generated_at: 2026-12-14T11:13:19.324160+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/search.ts

## Purpose
Shared pagination, sort and text-filter helpers for Mongo/Mongoose-backed repositories and services. It keeps search conventions in one place, so a new filter convention means changing this file and not every service. It also holds the guards that keep user-supplied search text from causing regex denial of service or server errors.

## Key elements
- **`PaginationInput` / `PaginationResult` / `PaginatedMeta`**: types for raw request page and size (both `unknown`), the normalized result (`page`, `pageSize`, `skip`), and the response meta (`page`, `pageSize`, `totalItems`, `totalPages`).
- **`MAX_CONFIGURED_PAGE_SIZE`** (100): ceiling for the deployment-configured default page size. It is duplicated from `openapi.yaml` on purpose. It is exported so `readAll` callers can use the same page size.
- **`normalizePagination(input)`**: defaults the page to 1 and coerces non-numbers. A caller-supplied `pageSize` wins. Otherwise the default is `min(100, NODE_SETTINGS_PAGINATION_PAGE_SIZE)` from `persistenceConfig()`. It computes `skip`. It does not clamp the caller's out-of-range values, because the HTTP schemas already reject those with a 422.
- **`buildPaginatedMeta(pagination, totalItems)`**: builds the meta object, with `totalPages = ceil(totalItems / pageSize)`.
- **`readAll(fetchPage, pageSize)`**: pages through `fetchPage(1..n)` until a page returns fewer than `pageSize` items. It returns all items collected, so exports are never silently truncated.
- **`escapeRegex(value)`**: escapes regex metacharacters so search text matches literally.
- **`toSearchPattern(value)`**: accepts a string or number, strips C0 control characters and DEL (a NUL causes a Mongo server error), trims, then escapes. It returns `undefined` if nothing is left.
- **`addTextFilter(where, text, fields)`**: sets a case-insensitive `$or` of `$regex` clauses across `fields`. It is a no-op when the pattern is `undefined`.
- **`addRegexFilter(where, field, value)`**: does the same for a single field.
- **`DEFAULT_SORT`**: `{ createdAt: -1, _id: -1 }`.
- **`withTiebreaker(sort)`**: appends `_id: -1` unless the sort already names `_id`.
- **`SORT_COLLATION`**: `{ locale: 'en', strength: 2 }`, which is case-insensitive.
- **`SortSchema` / `sortCollation(schema, sort)`**: returns `SORT_COLLATION` only if some sorted path is a free-text String (not an enum). Otherwise it returns `undefined`.
- **`resolveSort(tokens, sortable)`**: turns validated `-field` tokens into a Mongo sort through a wire-field-to-path whitelist. It drops unknown fields and non-string tokens, and the first mention of a field wins. It uses `Object.hasOwn` so prototype keys don't resolve. It appends the `_id` tiebreaker and returns `undefined` if no token survived.
- A further helper follows `resolveSort`: it reads the caller's `sort` key off a whole filter bag. The rest of the file is not covered here.

## Relationships
- **`config.ts`**: `normalizePagination` reads `persistenceConfig().NODE_SETTINGS_PAGINATION_PAGE_SIZE`.
- **`create-repository.ts`**: a persistence-layer neighbor. The comments mention `search()` issuing separate count and page queries, so the sort and collation helpers are shaped for that.
- **`docs/understand/defences/denial-of-service.md`, `injection.md`**: document the defences implemented here, namely regex escaping and control-character stripping.
- **Module repositories and services** (`audit-logs`, `orders`, `api-keys`, `delivery/board`, `inventory/levels`, `locales/entries`, `notes/crud`, `notes/personal-data`, `orders/actions`): graph neighbors that consume these helpers. `readAll` is aimed at personal-data exports, as in `notes/personal-data`.

## Notes
- Paging stability depends on a total sort order. Any query using `skip` should use `withTiebreaker`, `resolveSort` or `DEFAULT_SORT`.
- The collation applies to the whole query, including filters, so pass it to both the page and the count query.
- `$regex: ''` matches everything, which is why `toSearchPattern` returns `undefined` and not an empty string.
- `readAll` assumes every call uses the same fixed `pageSize`. A short page is treated as the last one.
