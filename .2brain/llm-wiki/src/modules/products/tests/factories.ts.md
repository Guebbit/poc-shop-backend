---
source: src/modules/products/tests/factories.ts
source_sha256: 6c9484c9fd7c23ed5d0a1de59c0d53ffd33740db773c1f0e7d51c825805a0984
context_sha256: 82e4b63b166f87065fb5bca97161ff46800cd897367537f4036ae2d81ea36a25
generated_at: 2026-12-14T13:55:21.528835+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/factories.ts

## Purpose
Test-database product factories for the `products` module. The pure builder (`makeProduct`) lives one level up in `src/modules/products/factories.ts`, which the demo catalogue is also built from. This file persists what that builder returns and seeds the matching stock level row. Sibling module tests use it to create, read, save, delete and inspect products and their stock counters without importing other modules' models.

## Key elements
- `makeProduct`, `ProductOverrides`: re-exported from `../factories` (`src/modules/products/factories.ts`).
- `productRepository`: re-exported live repository object. It is meant for `jest.spyOn` when a test needs to check whether a write failed or was retried.
- `StockOverrides`: stock fixture options `onHand` (default 10), `reserved`, `backorderLimit` (`null` means no cap) and `backordered`.
- `seedStockLevel` (internal): upserts a row into the raw `stocklevels` collection with `$setOnInsert`. It computes `available` with `availableStock`. `backorderLimit` defaults to `0` and `reserved` and `backordered` default to `0`.
- `createProduct(overrides)`: builds a product with `makeProduct`, creates it via `productRepository.create`, then seeds its stock level. Stock keys go only to the level row. It returns the `ProductDocument`.
- `readProduct(id)`: fetches the hydrated document with `productRepository.findById`.
- `saveProduct(document)`: persists an in-memory-mutated document.
- `deleteProduct(document)`: removes a product.
- `countersOf(productId)`: reads `onHand`, `reserved` and a computed `available` from the `stocklevels` collection, so tests can assert that units moved.

## Relationships
- Depends on `../factories` (builder), `../model` (`productModel`, `ProductDocument`), `../repository` (`productRepository`) and `../domain/stock` (`availableStock`).
- Its neighbors are cart, addresses and account tests, including the cart checkout, backorder, line-availability, line-cap, idempotent-add and merge tests. They use these helpers to create products and to check stock after checkout or cart operations.
- It touches inventory data only through the `stocklevels` collection by name. It does not import any inventory module.

## Notes
- `createProduct` defaults to `onHand: 10`. A "no stock" test must pass `onHand: 0` explicitly.
- Production creates stock levels through the `PRODUCT_CREATED` event handled by `receive()`. These factories bypass that event.
- `seedStockLevel` uses `$setOnInsert`, so an existing level row for the product is not overwritten.
- `readProduct` reads through the repository rather than `productService`, which the file says is deliberate so that a generic hydrated write does not leak into the production barrel.
- `productRepository` is re-exported because a wrapper function would not intercept calls made inside `productService`.
- `countersOf` takes `unknown` and converts it with `new Types.ObjectId(String(...))`.
