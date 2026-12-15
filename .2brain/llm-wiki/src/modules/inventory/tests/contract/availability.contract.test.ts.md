---
source: src/modules/inventory/tests/contract/availability.contract.test.ts
source_sha256: 380822d518c92408ac38e4a90be3ae9324309dca81341ded2082a1e801ac4df9
context_sha256: ff14598683822df500315eb2ab54343e6c079697df730bf2067f5a73a95326a8
generated_at: 2026-12-14T12:41:58.046215+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/contract/availability.contract.test.ts

## Purpose
Contract tests for the availability reads under `/products`. They cover the single-product read, the batch read, the batch size bound, the rule for omitting products, and who may see a hidden product. The rule that turns settings and counts into an availability value is tested in the products unit suite, not here.

## Key elements
- `query(list)`: a local helper that builds a repeated `id=` query string.
- `describe('GET /products/{id}/availability')`:
  - `in_stock` returns `quantityAvailable` and no date. The response has `cache-control: public, no-cache`.
  - `out_of_stock` returns `quantityAvailable: 0`, including for a product that is not purchasable.
  - `preorder` returns the release day as `availabilityDate`. The test sets a backorder limit through `PATCH /inventory/levels/{id}` as admin.
  - `backorder` returns the restock day as `availabilityDate`. A `null` limit leaves `quantityAvailable` absent.
  - A backorder with no restock date gets the shop day `BACKORDER_PROMISE_DAYS` days from now.
  - An unknown id and a malformed id both return 404.
  - An inactive product returns 404 to a guest and 200 to an admin.
  - A repeated request with `If-None-Match` set to the ETag returns 304.
- `describe('GET /products/availability')`:
  - Returns `items` for every requested product.
  - Leaves out unknown ids and still answers the rest.
  - Answers a duplicated id once.
  - Treats an upper-case id as its stored spelling, so it appears once beside its lower-case twin.
  - Leaves out a hidden product for a guest and includes it for an admin.
  - Accepts 100 ids and returns 422 for 101.
  - Returns 422 for a malformed id with a `VALIDATION_ERROR` whose `details.field` matches `id` or `id.<n>`.

## Relationships
- `@tests/contract` is imported for its side effects, as the shared contract-test setup.
- `setupTestDb` (from `tests/support/setup-test-db.ts`) prepares the test database.
- `api` and `authenticateAs` (from `tests/support/http.ts`) make HTTP requests and produce an admin bearer token.
- `createProduct` (from `src/modules/products/tests/factories.ts`) seeds products with `onHand`, `active`, `purchasable`, `allowBackorder`, `releaseDate` and `restockDate`.
- `MISSING_ID` (from `tests/support/ids.ts`) supplies a well-formed id that matches no product.
- `BACKORDER_PROMISE_DAYS` and `shopDayOf` (from `src/modules/shop/index.ts`) are used to compute the expected promised date.
- `DAY_MS` (from `src/domain-primitives/time.ts`) converts the promise days to milliseconds.
- The other listed neighbors (`tests/support/api.ts`, `tests/support/contract.ts`, `tests/support/zammad-stub.ts`, `src/modules/shop/service.ts`, `src/modules/stats/controllers/respond.ts`) are not imported directly. The only link visible here is that `@tests/contract` is imported.

## Notes
- The batch test name says the batch read is "answered by inventory rather than `/products/:id`". This means `/products/availability` must not be handled as an id route.
- The test that sets the date promise computes the expected value from `Date.now()`, so it depends on the current time.
- The capital-letter id test first asserts that `id.toUpperCase()` differs from `id`. This guards against an id with no letters, which would prove nothing.
