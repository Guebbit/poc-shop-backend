---
source: src/modules/products/openapi.yaml
source_sha256: 347e2ae9afd52e9ae1fffd8b2acf2e04390d908118271fcbe88b4fca43eebcdc
context_sha256: c9c7add4a496149309d2503a669606eeaabe46618310cf6e7a1700da4a74d8af
generated_at: 2026-12-19T12:05:25.162049+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/openapi.yaml

## Purpose
The OpenAPI 3.1.0 contract (v0.1.0, titled "products — module contract") for the products module. It defines the catalogue endpoints, their security, parameters, responses, caching behavior and error codes. Shared parameters, responses, headers and schemas are pulled in from `shared/contracts/openapi.root.yaml` by `$ref`.

## Key elements
- **Tag `Products`** (`x-family: Catalogue`): the tag every operation in this file uses.
- **`x-error-codes`** (module level): declares `PRODUCT_NOT_DELETED` (409). It is returned when a restore names a product that is not soft-deleted.
- **`GET /products`** (`listProducts`): a paginated list.
  - It is open to guests and also accepts bearer or API-key auth.
  - Parameters:
    - Shared: `PageParam`, `PageSizeParam`, `TextParam`, `IdParam`.
    - `sort`: JSON:API style, e.g. `?sort=-price,title`, typed by `ProductSort`.
    - Filters: `category`, `tag`, `priceMin`, `priceMax`, `title`, `active`, `purchasable`, `deleted` (`DeletedFilter`: `exclude` by default, `only`, or `include`).
  - `x-cache: revalidate`.
  - The `Cache-Control` value depends on the caller:
    - `public, no-cache` for callers who see what a guest sees.
    - `private, no-cache` for staff who see more.
    - `private, no-store` for a draft-language preview.
  - Each row's `actions` is all `false` for callers served from the shared cache.
- **`POST /products`** (`createProduct`): creates a product, with JSON or `multipart/form-data` bodies (`CreateProductRequest` / `CreateProductRequestMultipart`).
  - It requires `create:Product` and `update:Translation`.
  - It takes an `Idempotency-Key` header and declares `IDEMPOTENCY_IN_FLIGHT` (409) and `IDEMPOTENCY_KEY_MISMATCH` (422).
  - It returns 201 with a `Location` header and a `Product` body.
  - It can also return 401, 403, 409, 422 and 429.
  - `title` and `description` are in the default language (`NODE_FALLBACK_LOCALE`). `translations` holds the other locales.
  - A new product has no stock. Stock enters only via `POST /inventory/levels/{productId}/receive`.
- **`GET /products/facets`** (`getCatalogFacets`): public categories and tags with counts of visible products, sorted by count descending and then name. The counts are catalogue-wide. It is cached with `max-age=3600`, `stale-while-revalidate=60` and `stale-if-error=300`.
- **`GET /products/{id}`** (`getProductById`): returns the product detail. It is equivalent to `GET /products?id={id}`.
  - Callers with `read:Translation` also get `translations` and `source`.
  - Staff with `display:Locale` may preview a draft language.
  - It uses `x-cache: revalidate`, and its 200 response is `public, no-cache` or `private, no-cache`.
  - A body that varies by caller is never stored in the shared cache.
- **`PUT /products/{id}`** (Replace product): the next operation under `/products/{id}`. Only its start is visible here.

## Relationships
- `src/modules/products/cases/availability.cases.yaml` is a neighbor in the dependency graph. The visible portion of this file shows no direct interaction with it.

## Notes
- The shared components this file references (parameters such as `PageParam`, `IdPathParam` and `IdempotencyKeyHeader`; responses such as `Unauthorized` and `ValidationError`; the `Location` header; and the `NonNegativeDecimalAmount` and `DeletedFilter` schemas) live in `shared/contracts/openapi.root.yaml`. Local schemas are referenced via `#/components/schemas/...`: `ProductSort`, `ProductsResponse`, `Product`, `CreateProductRequest`, `CreateProductRequestMultipart`, `CatalogFacetsResponse`.
- `x-versioned` on `/products` (`[post]`) and `/products/{id}` (`[get, put, patch, delete]`) is a bundler hint. For `/products`, the comment says it adds `ETag` and `Content-Location` to 2xx answers. For `/products/{id}`, it says the bundler adds the `If-Match` parameter and 412 to the listed writes, and `ETag` to the 200s.
- The `category` and `tag` filters are declared both as query parameters here and in `SearchProductsRequest`. The controller merges query and body, so `GET /products?category=x` and `POST /products/search {category}` are the same filter.
- The `deleted` filter is admin-effective. A caller who cannot see deleted rows at all gets an empty page for `only`.
- The `purchasable` filter is open to every caller, because off-sale products are publicly listed.
- A comment says `uploadLimiter` sits in front of `POST /products` (see `routes.ts`), which explains its 429.
- Passing a default-language key in `translations` returns 422.
