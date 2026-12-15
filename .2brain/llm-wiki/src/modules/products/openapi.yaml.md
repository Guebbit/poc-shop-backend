---
source: src/modules/products/openapi.yaml
generated_at: 2026-12-14T13:51:47.464152+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the `products` module (version `0.1.0`). It describes the catalogue's HTTP operations: listing, searching, creating and managing products and their images. The `Products` tag (family `Catalogue`) groups them.

## Key elements
- **`tags`**: declares the `Products` tag with `x-family: Catalogue`.
- **`x-error-codes`**: module-level error catalogue. It defines `PRODUCT_NOT_DELETED` (409), returned when a restore targets a product that isn't soft-deleted.
- **`GET /products`** (`listProducts`):
  - Open to guests, bearer or API key (`security: [{}, bearerAuth, apiKeyAuth]`).
  - Has `x-cache: revalidate`.
  - Query params: shared `PageParam`, `PageSizeParam`, `TextParam` and `IdParam`. It also takes `sort` (a comma-separated list where `-` means descending, using `ProductSort`), `category`, `tag`, `priceMin`, `priceMax`, `title`, `active`, `purchasable` and `deleted`. `deleted` uses the `DeletedFilter` values `exclude` (the default), `only` and `include`.
  - Returns `ProductsResponse`.
  - `Cache-Control` depends on the caller: `public, no-cache` for guest-equivalent callers, `private, no-cache` for staff who see more, and `private, no-store` for a draft-language preview.
  - Each row's `actions` is all `false` for callers served from the shared cache.
- **`POST /products`** (`createProduct`):
  - Requires `create:Product` and `update:Translation`.
  - Accepts `application/json` (`CreateProductRequest`) or `multipart/form-data` (`CreateProductRequestMultipart`).
  - Takes an `Idempotency-Key` header.
  - Returns 201 with a `Location` header and a `Product` body.
  - Possible errors are 401, 403, 409 (SKU collision, or an idempotency request still in flight), 422 (including an idempotency key reused with a different body) and 429.
  - `title` and `description` are in the default language (`NODE_FALLBACK_LOCALE`). `translations` holds the other languages, and a default-language key there is a 422.
  - New products start with zero stock. Stock comes only from `POST /inventory/levels/{productId}/receive`.
- **`GET /products/facets`** (`getCatalogFacets`):
  - Public (`security: []`).
  - Returns categories and tags with counts of visible products, sorted by count descending and then name.
  - Counts are catalogue-wide and ignore any filters already chosen.
  - Cached with `public, max-age=3600, stale-while-revalidate=60, stale-if-error=300`.
  - Returns `CatalogFacetsResponse`.
- **`GET /products/{id}`** (`getProductById`):
  - Equivalent to `GET /products?id={id}`.
  - Returns `Product`.
  - Callers with `read:Translation` also get `translations` and `source`.
  - Draft-language preview needs `display:Locale`.
  - Caller-dependent bodies are never put in the shared cache.
  - Responds 401 or 404 on failure.

## Relationships
- `src/modules/products/authorization.yaml` is the sibling file for the same module. The scopes used here (`create:Product`, `update:Translation`, `read:Translation`, `display:Locale`) are referenced by name in this file's `security` entries and descriptions.

## Notes
- `x-versioned` on `/products` (`[post]`) and `/products/{id}` (`[get, put, patch, delete]`) is a bundler instruction. The bundler adds `ETag` and `Content-Location` to 2xx responses on `/products`. On `/products/{id}`, it adds the `If-Match` parameter and a 412 response to the listed writes, plus `ETag` on the 200s.
- `x-cache` is a custom extension (`revalidate`, or `"max-age: 3600"` on facets).
- Most parameters, responses, schemas and the `Location` header are `$ref`s into `../../../shared/contracts/openapi.root.yaml`, and module schemas such as `Product`, `ProductsResponse`, `ProductSort` and `CatalogFacetsResponse` are referenced through `#/components/schemas/...`.
- `category` and `tag` are declared both as query params here and in `SearchProductsRequest`. The controller merges query and body, so `GET /products?category=x` and `POST /products/search {category}` are the same filter.
- `POST /products` sits behind `uploadLimiter` (see `routes.ts`), which explains its 429 response.
- Per-operation `x-error-codes` (for example `IDEMPOTENCY_IN_FLIGHT` on 409 and `IDEMPOTENCY_KEY_MISMATCH` on 422) list the named error codes for a status.
