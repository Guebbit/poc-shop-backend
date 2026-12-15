---
source: src/modules/products/routes.ts
generated_at: 2026-12-14T13:52:25.484931+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/routes.ts

## Purpose
Defines the Express router for the product catalogue. Reads are public (storefront, anonymous-friendly) and cached where the answer doesn't depend on the caller. Writes are guarded per-route. Static segments (`/search`, `/facets`) are declared before `/:id` so they aren't swallowed by it.

## Key elements
- `router`: the exported Express `Router`. It applies `getAuth` to every route, with no identity guard at router level.
- `cacheScopeKey`: a `scopeKey` predicate. It is true only when `hasAnonymousReadScope(productService.callerScope, request.caller)` holds and the caller can't see translations (`canSeeTranslations`). Callers who read more than a guest bypass the cache.
- `cacheProductsSearch`: a `setCache` middleware (`HOUR_SECONDS`, tag `products`, `keyAs: 'products:search'`, `browserRevalidate`). `GET /` and `POST /search` share it, so each warms the other.
- Routes:
  - `POST /search` and `GET /`: `previewDraftLanguage`, `cacheProductsSearch`, `getProducts`.
  - `GET /facets`: cached for an hour, language-neutral, with `scopeKey: () => true`. Runs `getCatalogFacets`.
  - `GET /:id`: `previewDraftLanguage`, cached with `browserRevalidate`, then `getProductItem`.
  - `POST /`: create. Chain: `uploadLimiter`, `isAuthOrCredential`, `create:Product` and `update:Translation` permissions, cache invalidation, `upload.image()`, `idempotencyKey`, then `createProduct`.
  - `PUT /:id` (`replaceProduct`) and `PATCH /:id` (`updateProduct`): require `update:Product` and `update:Translation`, with the same limiter, invalidation and upload steps. Neither uses `idempotencyKey`.
  - `DELETE /:id` (`deleteProducts`): requires `delete:Product`. It is a soft delete unless `?hardDelete=true`.
  - `POST /:id/restore` (`restoreProducts`): requires `delete:Product`.
  - `DELETE /:id/hard`: the same `deleteProducts`, with `routeFlag('hardDelete')` setting the flag from the path.

## Relationships
- **Controllers** (`get-products`, `post-product`, `delete-products`, `post-product-restore`, `get-product`, `get-catalog-facets`): the route handlers. `get-products` also exports the cache key config (`searchProductsKeyParameters`, `searchProductsKeyValues`, `searchProductsOrderedParameters`).
- `@kernel/middlewares/authorizations`: supplies `getAuth`, `isAuthOrCredential` (allows a user or an M2M credential such as a PIM or supplier feed) and `requirePermission`.
- `@kernel/middlewares/locale-preview`: `previewDraftLanguage` runs before `setCache`.
- `@kernel/access/query`: `hasAnonymousReadScope`, used by `cacheScopeKey`.
- `@infrastructure/http/middlewares/cache`: `setCache` and `invalidateCache(['products'])`.
- `@infrastructure/http/middlewares/rate-limit` (`uploadLimiter`), `@infrastructure/http/middlewares/idempotency` (`idempotencyKey`) and `@infrastructure/http/middlewares/route-flag` (`routeFlag`): per-route middleware as listed above.
- `@infrastructure/http/middlewares/upload`: supplies `upload.image()`, the multipart parser used on create, PUT and PATCH.
- `@domain-primitives/time`: `HOUR_SECONDS`, the cache TTL.

## Notes
- Order matters. `previewDraftLanguage` must precede `setCache`, because the cache key uses `request.locale`. Otherwise a draft-language answer could be stored under a live key.
- Writes need two permissions (`Product` plus `Translation`), and neither alone completes the write.
- `idempotencyKey` comes after `upload.image()`, so it fingerprints the parsed multipart body. It is applied only to create.
- `/facets` skips `cacheScopeKey` on purpose. `productService.facets()` always scopes to active rows, so every caller shares one answer.
- `browserRevalidate` on search and `:id` makes browsers check for a 304 before reusing a copy. Staff edits clear Redis but can't reach a browser's copy.
