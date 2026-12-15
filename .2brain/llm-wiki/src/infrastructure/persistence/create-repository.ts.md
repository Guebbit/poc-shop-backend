---
source: src/infrastructure/persistence/create-repository.ts
source_sha256: fc2bf7d52533da03a4b273b66c5626243c127feb1ce56c2846f25c4ce617ea9d
context_sha256: 067a66a290a0a531d9d752d4f0f8cbdb05a18343601fd19183dbfee8237d02b3
generated_at: 2026-12-14T11:11:32.544470+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/create-repository.ts

## Purpose
The generic repository factory that every module's `repository.ts` builds on. It provides CRUD plus search against a Mongoose model and a declared `SearchSpec`. Modules therefore don't hand-roll `$regex`, `$elemMatch`, `ObjectId` conversion or the lean-to-wire mapping. A module spreads the factory result into its own repository object. There is no `extends` and no protected hook, so a module that can't honour part of the contract narrows its own type.

## Key elements
- **`createRepository`**: the factory itself. It is configured with the model, a `SearchSpec` and a `transform`, and takes a `TWire` type parameter. Its configuration interface and implementation are past the visible part of the file, so this page doesn't describe them further.
- **`SearchSpec`**: declares what a collection can be filtered and sorted by. Filter key maps to Mongo path in these groups:
  - `objectIds`, `exact` and `booleans`.
  - `regex` and `arrayRegex`.
  - `text`, a list of paths searched together.
  - `sortable`, which maps wire field to path. A field absent here is unsortable.
  - `ranges` and `dateRanges`, each with `min` and `max` filter keys.
  - `presence`, for a field that holds a value or doesn't.
  - `softDelete`, the path of the soft-delete stamp, driven by the `deleted` filter (`only`, `exclude`, `include`).
- **`buildWhere(filters, spec)`**: compiles a filter bag into a Mongo query. It is also exposed on the factory result, so aggregations can build a `$match` from the same rules.
- **`Lean<TDocument>`**: the `.lean()` result type. It has no `Document` machinery and no `id` virtual, and `_id` is restored.
- **`Wire<TDocument>`**: `Lean` with `_id` replaced by a string `id`. This is the default wire shape when `transform` only renames the id.
- **`FindAllOptions`**: `sort`, `collation`, `skip` and `limit`. `limit` defaults to `FIND_ALL_LIMIT` (1000), a backstop against unbounded scans rather than a page size.
- **`PaginatedResult<TWire>`**: `{ items, meta }`.
- **`toObjectId`**: coerces to `ObjectId` and throws on a malformed id.
- **`isObjectIdString`**: strict type guard for a 24-hex string, via Mongoose `isObjectIdOrHexString`. It is described as the one id check of the codebase.
- **`toStoredId`**: lower-cases a hex id and returns any other text unchanged.

## Relationships
- **`./search`**: supplies pagination (`normalizePagination`, `buildPaginatedMeta`, `PaginatedMeta`), filter helpers (`addTextFilter`, `addRegexFilter`, `toSearchPattern`) and sort helpers (`DEFAULT_SORT`, `withTiebreaker`, `sortCollation`, `sortOf`, `SORT_COLLATION`).
- **`./versioning`**: imports `checkedDelete`, `fencedSave` and `DeleteOutcome`.
- **`./serialize`**: imports the `SerializeTransform` type.
- **Module repositories**: `src/modules/account/repository.ts`, `src/modules/addresses/repository.ts` and `src/modules/api-keys/repository.ts` are among the graph neighbours that build on this factory.
- **Docs**: the `injection.md` and `denial-of-service.md` defence pages are graph neighbours. The code's regex-escaping and `FIND_ALL_LIMIT` choices relate to those concerns.

## Notes
- `booleans` and `presence` filters must already be real booleans. Controllers decode them first, because `?active=false` arrives as the truthy string `'false'`.
- Empty, blank or nullish filter values are skipped, so `?text=` is an absent filter.
- A malformed id in an `objectIds` filter throws, including inside a batch. It does not silently return an empty page.
- `softDelete` has no default. A read that omits `deleted` sees every row, and the HTTP contract owns the `exclude` default.
- `arrayRegex` uses `toSearchPattern`, which strips control characters as well as escaping. A NUL would otherwise cause a 500.
- Unparseable range and date bounds are dropped rather than sent to Mongo, and one-sided ranges are allowed.
- `presence: true` becomes `{ $ne: null }` and `false` becomes `null`, which matches both a missing and an explicit-null field.
