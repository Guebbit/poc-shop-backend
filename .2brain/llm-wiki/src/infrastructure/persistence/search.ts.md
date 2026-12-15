---
source: src/infrastructure/persistence/search.ts
source_sha256: 86187035b140c392dc5ee6835706ff0b39b11f82e27022c1b487c65db6021874
context_sha256: 7c1c9603aee98b85ac809703d8ae84fb9ada5ef422fd0a2ad91789d8793406a0
generated_at: 2026-12-15T06:06:07.786847+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/search.ts

## Purpose
Shared pagination, filter and sort helpers for the Mongo/Mongoose persistence layer. It keeps search conventions in one place, so a new convention changes one file instead of every service. It also makes user-supplied search text safe to use in `$regex` queries.

## Key elements
- **`normalizePagination(input)`** applies defaults and returns `{ page, pageSize, skip }`.
  - Inputs are `unknown` because they come straight off a request.
  - It only guards structurally: page is at least 1, and non-numbers fall back to defaults.
  - It does not clamp a caller's out-of-range values, because the HTTP schema layer rejects those with a 422.
  - When the caller gives no page size, it falls back to `NODE_SETTINGS_PAGINATION_PAGE_SIZE` from `persistenceConfig()`, capped at `MAX_CONFIGURED_PAGE_SIZE`. An explicit caller `pageSize` still wins.
- **`MAX_CONFIGURED_PAGE_SIZE`** is 100. It mirrors `PageSize.maximum` in `openapi.yaml` and is exported for `readAll` callers.
- **`buildPaginatedMeta(pagination, totalItems)`** returns `{ page, pageSize, totalItems, totalPages }`.
- **`readAll(fetchPage, pageSize)`** pages through `fetchPage` until a page comes back shorter than `pageSize`, then returns all items.
  - It exists so personal-data exports are never silently truncated.
  - It accumulates into one array.
- **`escapeRegex(value)`** escapes regex metacharacters so search text matches literally.
- **`toSearchPattern(value)`** accepts only strings and numbers. It strips C0 control characters and DEL, trims, then escapes. It returns `undefined` if nothing searchable remains.
- **`addTextFilter(where, text, fields)`** sets a case-insensitive `$or` of `$regex` clauses across several fields.
- **`addRegexFilter(where, field, value)`** sets a case-insensitive `$regex` on a single field.
- **`DEFAULT_SORT`** is `{ createdAt: -1, _id: -1 }`.
- **`withTiebreaker(sort)`** appends `_id: -1` unless the sort already names `_id`.
- **`SORT_COLLATION`** is `{ locale: 'en', strength: 2 }`, a case-insensitive collation.
- **`SortSchema`** is the minimal interface needed from a Mongoose schema: a `path(name)` method.
- **`sortCollation(schema, sort)`** returns `SORT_COLLATION` only when a sorted path is a free-text string (not an enum). Otherwise it returns `undefined`.
- **`resolveSort(tokens, sortable)`** turns `-`-prefixed wire tokens into a Mongo sort through a per-collection whitelist.
  - It drops unknown fields, uses `Object.hasOwn` to block prototype keys, and lets the first mention of a field win.
  - It ends the sort with `_id` via `withTiebreaker`.
  - It returns `undefined` if no token survived.
- The file continues past what is shown here; further helpers (the doc comment mentions resolving a sort from a whole filter bag) are not covered on this page.

## Relationships
- **`config.ts`**: `normalizePagination` reads `persistenceConfig().NODE_SETTINGS_PAGINATION_PAGE_SIZE`.
- **`create-repository.ts`**: the `DEFAULT_SORT` doc refers to `search()`, which issues a separate count query and page query. That is the context for the tiebreaker and collation helpers.
- **`docs/understand/defences/denial-of-service.md` and `injection.md`**: document the regex-escaping and control-character defences implemented here.
- **Module services and repositories** (api-keys, audit-logs, delivery board, inventory levels, locales entries, notes, orders): these are the consumers of the pagination, filter and sort helpers, as listed in the dependency graph.

## Notes
- Use `toSearchPattern` or the filter helpers rather than building `$regex` by hand. A NUL in a pattern causes a 500 on a public endpoint, and an empty pattern would match every document. That is why the helper returns `undefined` instead of `''`.
- Any query that uses `skip` needs a total order, so close its sort with `_id` (`withTiebreaker`). Otherwise tied documents can repeat or vanish across pages.
- Use the same collation for the page query and the count query.
- `readAll` assumes every `fetchPage` call requests a fixed `pageSize`. A short page is treated as the last page.
- `MAX_CONFIGURED_PAGE_SIZE` is deliberately duplicated from `openapi.yaml` rather than imported.
