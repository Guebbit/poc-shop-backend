---
source: src/modules/products/tests/integration/product-states.test.ts
source_sha256: 92883cd0341a9285709ed3d29ed72804b8179b362d629ead20871931c2dcf3ad
context_sha256: 5e5c61bcdd3164f9744c989a9a6f3b69ea34b84bad8b13ff0fb7aec739e3f211
generated_at: 2026-12-14T13:56:46.609878+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/product-states.test.ts

## Purpose
HTTP-level integration tests for the two product visibility flags. `active: false` hides a product from shoppers entirely. `purchasable: false` only takes it off sale, and the product stays visible. The tests check that anonymous users see off-sale products in listings and by id, and never see inactive ones, while staff can see inactive products. The module header points to `docs/modules/products.md#product-states`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `titlesOf(body)`: pulls the `title` strings out of a response body's `items` array.
- `seedStates()`: creates four products in parallel, one per state combination: on sale, off sale (`purchasable: false`), hidden (`active: false`), and hidden and off sale. It returns them in that order.
- `describe('GET /products, anonymously')`:
  - The default listing returns only the on-sale and off-sale products.
  - `?purchasable=false` returns only the off-sale product.
  - `?purchasable=true` returns only the on-sale product.
  - `?purchasable=false&active=false` still returns nothing, because an anonymous caller cannot ask for inactive products.
- `describe('GET /products/:id')`:
  - An off-sale product returns 200 with `purchasable: false, active: true`.
  - Both inactive products return 404, whatever their `purchasable` flag.
  - A user authenticated as the `editor` role gets 200 and `active: false` for an inactive product. The test names the `display:Product` permission.

## Relationships
- `src/modules/products/tests/factories.ts`: supplies `createProduct`, used to seed products with specific `title`, `active` and `purchasable` values.
- `tests/support/http.ts`: supplies `api()` (the request client) and `authenticateAsRole()` (returns a `bearer` header value). The file imports these from `@tests/http`.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`, imported from `@tests/setup-test-db`.
- `tests/support/api.ts`: a graph neighbor, but this file does not import it directly.

## Notes
- Listing assertions compare titles only. The listing tests do not check status codes or other fields.
- The default-listing test sorts titles with `toSorted()` before comparing, so it does not depend on ordering. The single-result filter tests do not need sorting.
- The tests rely on `seedStates()` being called inside each test. Data isolation depends on `setupTestDb()`.
