---
source: src/infrastructure/persistence/create-repository.ts
source_sha256: fc2bf7d52533da03a4b273b66c5626243c127feb1ce56c2846f25c4ce617ea9d
context_sha256: b90d3428e20fbc556b185bf7172e214d360ec976b6fafbf0f3f12c01b2a4c44f
generated_at: 2026-12-19T11:04:17.418901+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/create-repository.ts

## Purpose
The generic repository factory that every module's `repository.ts` builds on. It provides CRUD plus search, built once against a Mongoose model and a declared `SearchSpec`. Modules don't hand-roll `$regex`/`$elemMatch`/`ObjectId` conversion or the lean→normalized mapping. A module spreads the factory's result into its own repository object. There is no `extends` and no protected hook, so a module that can't honour part of the contract narrows its own type.

## Key elements
- **`Lean<TDocument>`**: the shape `.lean()` returns. It has the document's own fields, none of `Document`'s instance machinery, and no `id` virtual. `_id` is restored explicitly.
- **`Wire<TDocument>`**: the default wire shape. It is `Lean` without `_id`, plus a string `id`. A repository whose `transform` omits or derives fields composes its own `TWire` instead.
- **`FindAllOptions`**: `sort`, `collation`, `skip` and `limit` for `findAll`. `limit` defaults to the internal `FIND_ALL_LIMIT` of 1000, which is a backstop against unbounded scans and not a page size.
- **`SearchSpec`**: a per-collection declaration mapping filter keys to Mongo paths. Its groups are:
  - `objectIds`, `exact`, `booleans`, `regex`, `arrayRegex`
  - `text`, `sortable`, `ranges`, `dateRanges`
  - `presence`, `softDelete`
- **`buildWhere(filters, spec)`**: compiles a filter bag into a Mongo query. It is exposed as a bound `buildWhere` on the factory result, so repositories with aggregations can build a `$match` from the same rules.
- **`toObjectId(value)`**: coerces a value to a BSON `ObjectId`. It throws on a malformed id.
- **`isObjectIdString(id)`**: a type guard that is true only for a string of exactly 24 hex characters, in either case. It uses Mongoose `isObjectIdOrHexString`.
- **`toStoredId(id)`**: lower-cases a valid id and returns any other text unchanged.
- **`PaginatedResult<TWire>`**: `{ items, meta }`, where `meta` is a `PaginatedMeta`.
- **`createRepository`**: the factory itself. Its configuration interface and implementation fall past the visible part of the file, and the page doesn't describe them.

## Relationships
- **`./search`**: supplies the pagination, filter and sort helpers: `normalizePagination`, `buildPaginatedMeta`, `addTextFilter`, `addRegexFilter`, `toSearchPattern`, `DEFAULT_SORT`, `withTiebreaker`, `sortCollation`, `sortOf`, `SORT_COLLATION` and `PaginatedMeta`.
- **`./versioning`**: supplies `checkedDelete`, `fencedSave` and `DeleteOutcome`.
- **`./serialize`**: supplies the `SerializeTransform` type.
- **Module repositories** (`account`, `addresses`, `api-keys`, `audit-logs`): these are the consumers. Each spreads the factory result into its own repository object.

## Notes
- Empty, blank or nullish filter values are treated as absent. `?text=` adds no filter.
- `booleans` and `presence` require an already-decoded boolean. Controllers must coerce first, because `?active=false` arrives as the truthy string `'false'`.
- `softDelete` has no default. `deleted` of `only` keeps stamped rows and `exclude` keeps live ones. `include` or absent adds no clause, so an internal read that omits it sees every row.
- `objectIds` accepts an array (`$in`) or a scalar. A malformed id throws instead of returning an empty page. An empty array adds no filter.
- `regex` filters go through `addRegexFilter`. `arrayRegex` goes through `toSearchPattern`, which strips control characters as well as escaping. This avoids a ReDoS and a 500 on a NUL character.
- `ranges` and `dateRanges` bounds are each optional. A non-numeric or unparseable bound is dropped.
- `buildWhere` takes `filters: object` and casts it internally. Generated request DTOs are interfaces with no implicit index signature, so a stricter type would force a cast on every caller.
- `toObjectId` throws on purpose. An aggregation `$match` doesn't cast the way `find()` does, so a raw string would silently match nothing.
