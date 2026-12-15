---
source: src/modules/products/routes.ts
source_sha256: 1e5e29d0c46b34dab8fb5dfab2efbb2b8bb569c684cfeb136f3913abaf38f35d
context_sha256: f55e44d317bfc4164e1a98d90b66c4abbd053863d274c8b7f896bba434b7e809
generated_at: 2026-12-15T06:29:14.202778+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/routes.ts

## Purpose
Defines the Express router for the product catalogue. Reads are public (storefront, anonymous callers allowed) and writes need authentication plus permissions. Responses that don't depend on the caller are cached. Route order matters: static segments (`/search`, `/facets`) are declared before `/:id` so they aren't matched as ids.

## Key elements
- `router`: the exported `Router()`. `router.use(getAuth)` runs on every route and does not enforce identity.
- `cacheScopeKey(request)`: cache scope predicate. A caller shares the guest cache entry only if `hasAnonymousReadScope(productService.callerScope, request.caller)` is true and `canSeeTranslations(request.caller)` is false. Other callers, such as admins, bypass the cache.
- `cacheProductsSearch`: `setCache(HOUR_SECONDS, …)` tagged `products`. It is keyed on the `searchProducts*` parameters and values from `get-products`, uses the shared `keyAs: 'products:search'`, and sets `browserRevalidate`.
- Routes:
  - `POST /search` and `GET /`: `previewDraftLanguage`, `cacheProductsSearch`, `getProducts`.
  - `GET /facets`: `getCatalogFacets`, cached for an hour, language-neutral, with `scopeKey: () => true`.
  - `GET /:id`: `getProductItem`, cached with `cacheScopeKey` and `browserRevalidate`.
  - `POST /`: `createProduct`.
  - `PUT /:id`: `replaceProduct`.
  - `PATCH /:id`: `updateProduct`.
  - `DELETE /:id`: `deleteProducts`. The comment says soft delete unless `?hardDelete=true`.
  - `POST /:id/restore`: `restoreProducts`.
  - `DELETE /:id/hard`: `deleteProducts` with `routeFlag('hardDelete')`.

## Relationships
- **Controllers:** `get-products`, `post-product`, `delete-products`, `post-product-restore`, `get-product` and `get-catalog-facets` provide the handlers. `get-products` also exports the cache key parameters, values and ordering used by `cacheProductsSearch`.
- **`kernel/middlewares/authorizations`:** supplies `getAuth`, `isAuthOrCredential` and `requirePermission`.
- **`kernel/middlewares/locale-preview`:** `previewDraftLanguage` leads the three catalogue reads (`POST /search`, `GET /`, `GET /:id`).
- **`kernel/access/query`:** `hasAnonymousReadScope` backs `cacheScopeKey`.
- **`infrastructure/http/middlewares/cache`:** `setCache` on reads and `invalidateCache(['products'])` on every write.
- **`infrastructure/http/middlewares/rate-limit`:** `uploadLimiter` on create, PUT and PATCH.
- **`infrastructure/http/middlewares/upload`:** used on create, PUT and PATCH to handle image uploads.
- **`infrastructure/http/middlewares/idempotency`:** `idempotencyKey` on create only.
- **`infrastructure/http/middlewares/route-flag`:** `routeFlag('hardDelete')` on `DELETE /:id/hard`.
- **`domain-primitives/time`:** `HOUR_SECONDS` is the cache TTL.

## Notes
- `previewDraftLanguage` must run before `setCache`. The cache key is built from `request.locale`, so a draft answer could otherwise be stored under a live key.
- `POST /`, `PUT /:id` and `PATCH /:id` require both the `Product` permission (create or update) and `update:Translation`. Neither key alone completes the write.
- `idempotencyKey` comes after the upload middleware so it fingerprints the parsed multipart body. A product with no SKU has no other duplicate guard.
- `POST /search` shares its cache key with `GET /`, so either request warms the other. The POST spelling answers `no-store` regardless.
- `/facets` skips `cacheScopeKey` on purpose. `productService.facets()` always scopes to active rows, so every caller sees the same answer.
- `browserRevalidate` makes browsers check first (304 if unchanged), because a staff edit clears Redis but cannot clear a browser's copy.
- Soft-deleted products can be restored with `POST /:id/restore`. A second DELETE does not restore them.
- Write routes use `isAuthOrCredential`, so a machine credential such as a PIM or supplier feed can hold these permissions. Delete and restore have no `uploadLimiter`.
