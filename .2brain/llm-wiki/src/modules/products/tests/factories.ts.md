---
source: src/modules/products/tests/factories.ts
source_sha256: 6c9484c9fd7c23ed5d0a1de59c0d53ffd33740db773c1f0e7d51c825805a0984
context_sha256: 15efd6682a8cf6a96400f38905b08072a99d77232beb55c573bf2774e619f101
generated_at: 2026-12-19T12:05:51.667724+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/factories.ts

## Purpose
Test-only helpers that persist product fixtures to the test database. The pure builder (`makeProduct`) lives one level up, in `src/modules/products/factories.ts` (imported here as `../factories`). That file is also used to build the demo catalogue. This file only inserts what the builder returns. It also seeds the matching stock-level row, since stock belongs to `@modules/inventory` and not to the product.

## Key elements
- `makeProduct`, `ProductOverrides`: re-exported from `../factories`, so tests have one import point and there is only one `makeProduct`.
- `productRepository`: re-exported. It is the live repository object, meant for `jest.spyOn` when a test asserts that a write failed or was retried. A wrapper function would not intercept calls that `productService` makes internally.
- `StockOverrides`: the stock options a fixture can set.
  - `onHand` (defaults to 10).
  - `reserved`.
  - `backorderLimit` (`null` means no cap).
  - `backordered`.
- `createProduct(overrides)`: builds a product with `makeProduct`, saves it through `productRepository.create`, then seeds its stock level. It returns the Mongoose `ProductDocument`. Stock options go only to the stock row, and all other options go to the builder.
- `readProduct(id)`: reads the stored document through `productRepository.findById`, for asserting on persisted state.
- `saveProduct(document)`: persists a document that a test has mutated in memory.
- `deleteProduct(document)`: removes a product, for cleanup or negative-path fixtures.
- `countersOf(productId)`: reads the `stocklevels` row and returns `{ onHand, reserved, available }`. Tests use it to prove units actually moved. `available` comes from `availableStock`.
- `seedStockLevel` (internal): upserts the `stocklevels` row with `$setOnInsert`. `reserved` and `backordered` default to 0, and `backorderLimit` defaults to 0 when undefined.

## Relationships
- Imports `productModel` and `ProductDocument` from `../model`, and `productRepository` from `../repository`. It also imports `makeProduct` and `ProductOverrides` from `../factories`, and `availableStock` from `../domain/stock`.
- The listed neighbors are the account, addresses and cart tests (contract and integration). They use these fixtures to create products, to read or mutate them, and to check stock counters after checkout, backorder and availability scenarios.
- The header points to `../../users/tests/factories` for the reasoning behind having a single `makeProduct`.

## Notes
- `createProduct` defaults `onHand` to 10. A test about "no stock" must pass `onHand: 0` explicitly.
- Production creates stock levels through `PRODUCT_CREATED` → `receive()`. This factory skips that event for speed and writes the row itself.
- The `stocklevels` collection is reached by name through `productModel.db.collection(...)`, with no model import. That keeps `products` from importing a sibling module.
- `seedStockLevel` uses `$setOnInsert`, so it never overwrites an existing row.
- `readProduct`, `saveProduct` and `deleteProduct` deliberately bypass `productService`. The production barrel does not publish a generic hydrated read or write.
