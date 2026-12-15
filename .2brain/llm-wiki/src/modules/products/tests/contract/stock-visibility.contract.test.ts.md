---
source: src/modules/products/tests/contract/stock-visibility.contract.test.ts
source_sha256: 79701ccdb12d2a0baa13464ac7ea4c3c98e38207dd8301a0ea4d200f8b34bdb3
context_sha256: e9d4295b8f039746d29e25fd53e20e9e0730b7fb51e5b3d8a514f9a409b28215
generated_at: 2026-12-14T13:55:02.990863+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/contract/stock-visibility.contract.test.ts

## Purpose
Contract test asserting that the product API answer (detail and list) carries no stock data for any caller. Stock lives in the `inventory` module's own reads (`/products/{id}/availability` for shoppers, `/inventory/levels/{id}` for stock readers). The only differences allowed between roles are the `actions` the caller holds and the translator-only `translations` and `source`.

## Key elements
- `STOCK_FIELDS`: the eight stock-shaped fields that must never appear: `onHand`, `reserved`, `available`, `inStock`, `lowStock`, `buyable`, `preorder`, `backorder`.
- `dataOf(response)`: casts a response body to a plain record.
- `withoutRoleViews(obj)`: strips `actions`, `translations` and `source` so responses from different roles can be compared.
- `ROLES`: the callers each read is tried as. They are a guest (`undefined`), `customer`, `unverified`, `editor` (has product keys but no stock key), `manager`, `warehouse` and `admin`.
- `readAs(path, role)`: issues `GET` on `path`. A guest sends it as is. Any other role is authenticated through `authenticateAsRole` and the bearer is set as the `Authorization` header.
- Tests:
  - `GET /products/{id}`, run for every role: the response is 200 and has none of `STOCK_FIELDS`. The product is created with `onHand: 40`.
  - `GET /products/{id}`, manager vs guest: after `withoutRoleViews`, the two responses are equal.
  - `GET /products`, run for every role: the response is 200 and has 2 rows in `items` (products with `onHand` 12 and 0). No row has any stock field.

## Relationships
- `src/modules/products/tests/factories.ts`: supplies `createProduct({ onHand })` to seed products with stock.
- `tests/support/http.ts`: supplies `api()` for requests and `authenticateAsRole(role)` for bearer tokens.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to prepare the test database.
- `tests/support/contract.ts`: imported for its side effects through `@tests/contract`.
- `tests/support/api.ts`: not imported directly by this file.

## Notes
- The module doc says the product writes are covered in `tests/contract/product-write.test.ts`, which already creates the locales they need.
- The test passes `onHand` to the factory, so the product is seeded with stock. The assertions are that this stock does not leak into the product answer.
