---
source: src/modules/products/tests/contract/api.contract.test.ts
source_sha256: be01fc00f0950a015b3eec300ba76a06a5af5097109413badc292c32ce2617a2
context_sha256: 42c15c932ace1aa6fc0d87223a812c01cdb9ecbe70dd528b9cb6bf4422cc7730
generated_at: 2026-12-14T13:54:55.285253+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/products` HTTP endpoints. They check the shape of the wire response against `openapi.yaml`, including `additionalProperties: false`, which catches a field leaking into a payload. Behavioural rules, such as which products a role may see, are tested in the unit and service suites. These tests exist so that each contract branch is exercised at least once.

## Key elements
- `import '@tests/contract'`: a side-effect import that sets up the OpenAPI contract matching for responses.
- `setupTestDb()`: sets up the test database for the suite.
- `describe('GET /products — the filters it now publishes')`: covers the `title` and `active` filters.
  - A `title` filter narrows results for both admin and anonymous callers.
  - A stranger who passes `active=false` must not see unlisted products. The test asserts only that the unlisted row is absent. It does not pin the exact page, because the backends differ in how they enforce this: the Node backend overwrites the filter with the caller's scope, while the PHP twin returns an empty page.
- `describe('GET /products')`:
  - Anonymous, admin, empty-list and paginated cases.
  - `it.each` over invalid pagination (`pageSize=500`, `page=0`, `page=abc`, `page=1.5`). Each returns 422 with `application/problem+json`.
  - Blank `page=` and `pageSize=` are treated as absent, and the defaults are page 1 and pageSize 10.
  - The `id` batch filter:
    - A repeated `?id=` is accepted.
    - More than 100 ids returns 422.
    - An empty `id=` returns 422.
    - A duplicated id collapses to one row.
    - One malformed id in a batch returns 422.
  - Search `text` over 200 characters returns 422.
- `describe('the browser re-checks the product reads')`: asserts `Cache-Control` is `public, no-cache` for a guest `GET /products` and `no-store` for `POST /products/search`.
- `describe('POST /products/search')`:
  - A contract-match case.
  - `title`, `category` and `tag` over 200 characters return 422, in both the body and the query string.
  - A body of about 100,000 bytes of nested `[[[…]]]` is refused with 400 by the depth guard. It is never cached and never returns a 500.
- `describe('promise dates on the list reads')`: `releaseDate` and `restockDate` are serialised as the shop-day string (`YYYY-MM-DD`) on both list endpoints. The test builds its inputs with `startOfShopDay`.
- `titlesOf`: a helper that extracts titles, in order, from a list response.
- `describe('sort — …')`: seeds four products in `beforeEach` and tests `sort=` ordering. It covers a `-` prefix for descending order, case-insensitive text sorting, and multi-field sorting. The file shown here ends partway through this block.

## Relationships
- `tests/support/*`: `contract` provides the contract matching, `setup-test-db` the database lifecycle, `http` the `api()` and `authenticateAs()` helpers, and `environment` `withEnvironmentOverrides`.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds the data.
- `src/modules/products/repository.ts`: `productRepository` is imported, and the visible portion does not show how it is used.
- `src/modules/shop` (`startOfShopDay`): converts dates to shop-day boundaries for the promise-date test.
- `src/modules/locales` (`localeService`, `givenLocale` from the locales factories) and `src/infrastructure/i18n` (`refreshLocaleOverrides`, `registerLocaleOverrideProvider`, `resetLocaleOverrides`): imported for locale-override scenarios that appear in the part of the file not shown here.
- `src/modules/shop/service.ts` and `src/infrastructure/i18n/overrides.ts`: related through the dependency graph, but the visible portion shows no direct use.

## Notes
- The validation tests expect 422 with `application/problem+json`. They state that every search endpoint answers this way through shared schemas in `@infrastructure/http/schemas` and the root OpenAPI `Text` schema.
- The `POST /products/search` cache-control test says it expects `no-store` "whatever the shared declaration says".
- The `title`/`category`/`tag` length limit exists because those fields build the response-cache key before the controller runs.
- The promise-date tests use year 2999 dates so they stay in the future.
