---
source: src/modules/products/services/search.ts
source_sha256: f3435df6035dbf8703f7e30a4cdd1340043f0f12427a522b4b38818e1f1a0acd
context_sha256: 478ea890ba756403704b7743872214ee2b9657e7245dcbf5ed4a7bf33be220f2
generated_at: 2026-12-14T13:54:14.091216+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/services/search.ts

## Purpose
Product catalogue search for the products service layer. A free-text search is locale-aware. It returns products whose own columns match, plus products whose translated rows match in the caller's locale chain. The file also exposes the public catalogue facets.

## Key elements
- `search(filters, scope)`: base search, matching `POST /products/search`.
  - With a pattern from `toSearchPattern(filters.text ?? filters.title)`, it calls `searchWithTranslatedText`. Otherwise it calls `productRepository.search(filters, scope)` directly.
  - It then overlays translations on the result with `applyTranslations('product', items)`, in one batched query.
- `searchWithTranslatedText` (internal): builds the product's own match with `productRepository.buildWhere({ text, title })`.
  - It looks up translated entity ids with `searchTranslatedEntityIds`, using the locale chain from `localeCandidatesFor(getCurrentLocale())` and `previewDraftTag()`.
  - If any ids come back, it ORs the own match with `_id $in` those ids. If none do, it uses the own match alone.
  - It runs the repository search with `text` and `title` stripped from the filters, and merges the union into the scope with `withScope`.
- `TRANSLATABLE_SEARCH_FIELDS`: `['title', 'description']`. It is hardcoded here and not read from the translation registry.
- `searchForCaller(filters, scope, context)`: wraps `search()` for `GET /products` and `POST /products/search`. It sets each row's `actions` through `withActions`, using `standingOnRead(callerScope, context.caller)`.
- `facets()`: pass-through to `productRepository.facets()`. It returns the public catalogue's categories and tags with counts.

## Relationships
- **`../repository`**: `productRepository` supplies `search`, `buildWhere` and `facets`. Filtering, pagination and normalization happen there.
- **`./actions`**: `standingOnRead` and `withActions` supply per-row `actions` in `searchForCaller`.
- **`./read`**: `callerScope` is the scope type referenced in the `search` docs and is passed to `standingOnRead`.
- **`@infrastructure/i18n`** (`catalog.ts`, `context.ts` and `index.ts` are neighbors): `getCurrentLocale` and `localeCandidatesFor` give the caller's locale chain.
- **`@kernel/translation`**: `applyTranslations`, `searchTranslatedEntityIds` and `previewDraftTag` handle the translation lookup and overlay.
- **`@infrastructure/persistence/search`**: `toSearchPattern` and the `PaginatedMeta` type.
- **`@infrastructure/persistence/create-repository`**: `toObjectId` and `withScope`.
- **`@types`** (`src/types/index.ts`): `SearchProductsRequest`, `Product`, `FacetCount` and `CallerContext`.
- **`src/modules/products/controllers/get-catalog-facets.ts`** is a graph neighbor. Its relationship to this file is not visible here.

## Notes
- `search()` takes no `CallerContext`, so unit tests and other callers can use it without one. `searchForCaller` adds the caller-specific `actions`.
- Merge the union into the scope with `withScope`, not a spread. Both the union and the scope may carry `$or`.
- `text` and `title` are stripped before the second repository call so the own-match isn't ANDed in redundantly. `where.$or` already carries it.
- Searches are not reported from this file. The response cache hides most reads, so the frontend sends search events to Umami after consent.
- `facets()` only passes through today. It exists so controllers don't reach past the service layer into the repository (see `docs/understand/layers.md#what-each-layer-should-not-do`).
