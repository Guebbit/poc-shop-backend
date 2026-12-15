---
source: src/modules/products/openapi.yaml
source_sha256: 019634769bc281b7db211112f231550a86691b3fbbad8cbb614da4800cbde7d2
context_sha256: 5bd35308ec1c8fd85bf41e5dd8f1f9fa51fa1d4cf4cc1b84a2c2c0fc103239cb
generated_at: 2026-12-15T06:28:55.725924+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the `products` module (version `0.1.0`). It describes the catalogue endpoints: browsing, searching and managing products and their images. It is the module's source of truth for paths, parameters, request and response schemas, security requirements and error codes.

## Key elements
- **`tags`**: one tag, `Products` (`x-family: Catalogue`), which the module's operations file themselves under.
- **`x-error-codes`**: module-level custom error codes. `PRODUCT_NOT_DELETED` (409) is returned when a restore names a product that is not soft-deleted.
- **`/products`**
  - `x-versioned: [post]`: a bundler adds `ETag` and `Content-Location` to the 2xx answers.
  - `GET listProducts`: paginated list, with `x-cache: revalidate`.
    - Parameters: `PageParam`, `PageSizeParam`, `sort` (`ProductSort`, JSON:API style such as `-price,title`), `TextParam`, `IdParam`, `category`, `tag`, `priceMin`, `priceMax`, `title`, `active`, `purchasable` and `deleted` (`DeletedFilter`: `exclude`, `only` or `include`).
    - Security is optional (`{}`), bearer or API key.
    - Responses: 200 (`ProductsResponse`), 401 and 422.
  - `POST createProduct`: creates a product from JSON (`CreateProductRequest`) or multipart (`CreateProductRequestMultipart`).
    - Requires `create:Product` and `update:Translation`.
    - Takes an `Idempotency-Key` header.
    - Responses: 201 with a `Location` header, 401, 403, 409, 422 and 429.
- **`/products/facets`**: `GET getCatalogFacets` is public (`security: []`). It returns categories and tags with counts (`CatalogFacetsResponse`). It is cached with `max-age=3600`.
- **`/products/{id}`**: has `x-versioned: [get, put, patch, delete]`, which makes the bundler add `If-Match`, 412 and `ETag`.
  - `GET getProductById`: returns `Product`, with 401 and 404.
  - The file continues with `put` and other operations.

## Relationships
- The neighbor `authorization.yaml` is in the same module. The permission names used in `security` (`create:Product`, `update:Translation`) are the ones it would be expected to cover. The visible content doesn't show a direct reference to it.
- Local schemas such as `Product`, `ProductsResponse` and `CreateProductRequest` are referenced via `#/components/schemas/...`.

## Notes
- Listing and detail answers vary by caller, which changes the `Cache-Control` value:
  - `public, no-cache` is for callers who read what a guest reads.
  - `private, no-cache` is for staff who see more.
  - `private, no-store` is for draft-language previews, which need `display:Locale`.
  - A body that differs by caller is never stored in the shared cache.
- Each list row's `actions` is all `false` for callers answered from the shared cache.
- `category`, `tag` and the other filters are declared both here and in `SearchProductsRequest`. The controller merges query and body, so `GET /products?category=x` and `POST /products/search {category}` are the same filter.
- `title` and `description` are in the default language (`NODE_FALLBACK_LOCALE`). Other languages go in `translations`, and a default-language key there is a 422.
- A new product starts with no stock. Units are added only through `POST /inventory/levels/{productId}/receive`, which needs `create:StockMovement`.
- `POST /products` is rate-limited by `uploadLimiter` (see `routes.ts`). A 422 is also returned when an `Idempotency-Key` is reused with a different body. A 409 is also returned when a `sku` collides or the key names a request still in flight.
- Many parameters, responses and schemas are `$ref`s into the shared `openapi.root.yaml` contract (for example `PageParam`, `Unauthorized`, `ValidationError`, `NonNegativeDecimalAmount`).
- `x-cache`, `x-versioned` and `x-error-codes` are custom extensions consumed by the bundler and tooling. They are not standard OpenAPI.
