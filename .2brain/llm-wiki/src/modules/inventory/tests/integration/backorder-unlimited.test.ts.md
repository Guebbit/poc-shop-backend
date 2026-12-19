---
source: src/modules/inventory/tests/integration/backorder-unlimited.test.ts
generated_at: 2026-12-19T11:31:43.600208+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/backorder-unlimited.test.ts

## Purpose
Integration tests for the inventory module's backorder cap semantics. They cover three cases: an unlimited cap (`backorderLimit: null`), a closed cap (`0`), and a stock level row that lacks the `backorderLimit` field entirely. The file documents that a missing field is treated as closed, not unlimited. Its header links to `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `anOrderId()`: returns a unique, fixed-width order id built from the letter `d` followed by a zero-padded hex counter (23 digits), from a module-level counter. Holds are keyed by order id.
- `claim(productId, quantity)`: builds a `kind: 'backorder'` line for `reserveForOrder`.
- `productWithCap(limit)`: creates a product with `onHand: 0` and `allowBackorder: true`, calls `inventoryService.setBackorderLimit`, and returns the product id.
- `describe('an unlimited backorder cap')` tests:
  - Claiming 1000 units succeeds (`held: true`), and the stored level has `backorderLimit: null` and `backordered: 1000`.
  - `availableFor` reports `Infinity` for the product, not sold out.
  - `listPreorders` includes the product but omits the `backorderLimit` and `left` properties.
  - The same omission applies to a product that is neither a preorder nor open to backorder (`createProduct({ onHand: 0 })`, then `setBackorderLimit(null)`).
  - After 3 units are claimed, re-capping to 4 makes a further claim of 2 fail with `held: false` and `quantityAvailable: 1`.
- `describe('a closed backorder cap')` tests:
  - A cap of `0` refuses a claim of 1 (`held: false`, `quantityAvailable: 0`).
  - A level with the `backorderLimit` field removed is treated as closed (`held: false`).

## Relationships
- `src/modules/inventory/services/index.ts`: supplies `inventoryService`. The tests use `setBackorderLimit`, `reserveForOrder`, `availableFor` and `listPreorders`.
- `src/modules/inventory/repository.ts`: supplies `stockLevelRepository`, whose `findByProductId` is used to check the persisted `backorderLimit` and `backordered` values.
- `src/modules/inventory/model.ts`: supplies `stockLevelModel`, whose raw `collection` is used to `$unset` `backorderLimit` directly.
- `src/modules/products/tests/factories.ts`: `createProduct` creates the products under test.
- `tests/support/setup-test-db.ts`: `setupTestDb` sets up the test database.

## Notes
- The missing-field test uses the raw driver (`stockLevelModel.collection.updateOne`) because the schema would restore its default if the field were removed through the model.
- `anOrderId` is stateful per file, so ids are unique within it but not across test files.
- The `listPreorders` tests assert `items` has length 1 and read `items[0]`. This relies on `setupTestDb` giving each test a clean state, which the file doesn't show.
