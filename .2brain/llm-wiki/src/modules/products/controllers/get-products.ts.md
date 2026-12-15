---
source: src/modules/products/controllers/get-products.ts
source_sha256: d5d6f0fdc3839373396217082d7289c5a61371134d405f3829ffcf6674735bbe
context_sha256: b84b471a2b4aad902603f3d7486bf88b23883c50aef1464c3c0ae538124e9312
generated_at: 2026-12-14T13:49:39.752968+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/controllers/get-products.ts

## Purpose
Controller for listing and searching the product catalogue. It builds the query schema that both `GET /products` and `POST /products/search` validate against. It also derives the response-cache key inputs from that schema, and wires everything onto the shared `createSearchController` factory.

## Key elements
- **`searchProductsQuerySchema`** (private): extends the generated `SearchProductsBody` (from `@api/schemas.zod`, kept in sync with `openapi.yaml`). It overrides these fields:
  - `page` and `pageSize` use the shared `pageSchema` and `pageSizeSchema`. Absent values stay absent, because `normalizePagination` owns the defaults.
  - `priceMin` and `priceMax` are wrapped in `z.preprocess(blankToUndefined, …)`, so a blank value counts as no filter. The amount stays decimal text.
  - `active` and `purchasable` use `optionalBooleanSchema`, which reads query-string booleans from text.
- **`searchProductsKeyParameters`**: the keys of the schema's shape. These are the query parameters that go into the cache key. Deriving them from the schema keeps the key and the schema from drifting apart.
- **`extendSearchInput`** (private): maps `category` and `tag` to a single value, the first element of `coerceStringArray(...)`. OpenAPI models both as single-value filters, so arrays and CSV input are reduced to their first entry.
- **`searchProductsKeyValues(request)`**: runs `mergedSearchInput(request, extendSearchInput)` through the schema. It returns the parsed data, or `undefined` if validation fails (so nothing is cached).
- **`searchProductsOrderedParameters`**: `['sort']`. This is the array parameter whose order matters. Other arrays, such as `id`, are treated as sets, and the cache key sorts them.
- **`getProducts`**: the controller, built with `createSearchController` using `entity: 'products'`, the schema, `extendInput`, and a `runSearch`. `runSearch` calls `productService.searchForCaller(parsed, productService.callerScope(request.caller), callerContextOf(request))`.

## Relationships
- **`src/infrastructure/surfaces/create-search-controller.ts`**: supplies `createSearchController`, which builds `getProducts`, and `mergedSearchInput`, which merges request input for the cache key.
- **`src/infrastructure/http/schemas.ts`**: supplies `blankToUndefined`, `optionalBooleanSchema`, `pageSchema` and `pageSizeSchema` for the query schema.
- **`src/infrastructure/http/request.ts`**: supplies `callerContextOf`, which turns the request into the context passed to the service.
- **`src/modules/products/services/index.ts`**: provides `productService`, whose `searchForCaller` and `callerScope` do the actual search.
- **`src/modules/products/routes.ts`**: the route layer for this module. This file's exports (`getProducts` and the cache-key helpers) are meant for it to consume. The file itself does not show how routes.ts uses them.

## Notes
- The controller reads the same schema and the same `extendSearchInput` merge that the cache key uses. As a result, `priceMin: ""` and an absent `priceMin` produce the same key, and a request the controller would reject never gets a key.
- Per the doc comment, admins see all products, including inactive and deleted ones. Public callers see only active ones. This is applied through `callerScope(request.caller)` in the service, not in this file.
