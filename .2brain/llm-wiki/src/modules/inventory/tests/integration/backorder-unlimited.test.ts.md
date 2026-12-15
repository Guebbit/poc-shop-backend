---
source: src/modules/inventory/tests/integration/backorder-unlimited.test.ts
generated_at: 2026-12-14T12:42:55.911608+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/backorder-unlimited.test.ts

## Purpose
Integration tests for the inventory module's backorder cap semantics. They cover an unlimited cap (`backorderLimit: null`), a closed cap (`0`), and a stock-level row that lacks the `backorderLimit` field entirely. The last case must behave as closed, not unlimited. The file's `@see` points to `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `anOrderId()`: returns a unique, valid-looking order id (the letter `d` plus a 23-character zero-padded hex counter). Holds are keyed by order id.
- `claim(productId, quantity)`: builds one `kind: 'backorder'` line for `reserveForOrder`.
- `productWithCap(limit)`: creates a product with `onHand: 0` and `allowBackorder: true`, then calls `inventoryService.setBackorderLimit` with `limit`. It returns the product id as a string.
- `describe('an unlimited backorder cap')`:
  - A claim of 1000 units is held, and the stored level shows `backorderLimit: null` and `backordered: 1000`.
  - `availableFor` reports `available` as `Infinity`.
  - `listPreorders` includes the product but omits the `backorderLimit` and `left` properties.
  - The same omission applies to a product that is neither a preorder nor open to backorder, and that case also appears in `listPreorders`.
  - After 3 units are claimed, re-capping the product at 4 makes a later claim of 2 fail with `held: false` and `quantityAvailable: 1`.
- `describe('a closed backorder cap')`:
  - A cap of `0` refuses a claim of 1, with `quantityAvailable: 0`.
  - A level whose `backorderLimit` has been `$unset` refuses the claim (`held: false`).

## Relationships
- `src/modules/inventory/services/index.ts`: supplies `inventoryService`, the code under test. The tests use `setBackorderLimit`, `reserveForOrder`, `availableFor` and `listPreorders`.
- `src/modules/inventory/repository.ts`: supplies `stockLevelRepository`, whose `findByProductId` is used to check the persisted level.
- `src/modules/inventory/model.ts`: supplies `stockLevelModel`, whose `collection.updateOne` removes `backorderLimit` through the raw driver, bypassing the schema.
- `src/modules/products/tests/factories.ts`: supplies `createProduct`, which creates the products.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`, which sets up the database.

## Notes
- The test that removes `backorderLimit` uses the raw driver on purpose, because the schema would restore its default.
- `anOrderId` shares one module-level counter, so ids stay unique within the file.
- Tests rely on `listPreorders` containing only the product created in that test, since they assert `items` has length 1 and read `items[0]`. This assumes `setupTestDb` isolates or resets state between tests.
