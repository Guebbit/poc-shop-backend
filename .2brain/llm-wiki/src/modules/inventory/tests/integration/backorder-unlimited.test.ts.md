---
source: src/modules/inventory/tests/integration/backorder-unlimited.test.ts
generated_at: 2026-12-15T06:14:48.749245+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/backorder-unlimited.test.ts

## Purpose
Integration tests for the inventory module's backorder cap semantics. They cover three states. `backorderLimit: null` is unlimited, so claims have no ceiling. `0` is a closed cap that refuses claims. A stock-level document with no `backorderLimit` field at all is treated as closed, not unlimited. The file references `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `anOrderId()`: returns a unique order id for each call, formatted as the letter `d` followed by a 23-character zero-padded hex counter. Holds are keyed by order id.
- `claim(productId, quantity)`: builds a `kind: 'backorder'` line for `reserveForOrder`.
- `productWithCap(limit)`: creates a product with `onHand: 0` and `allowBackorder: true`, calls `inventoryService.setBackorderLimit`, and returns the product id string.
- `describe('an unlimited backorder cap')` asserts that:
  - Claiming 1000 units succeeds (`held: true`), and the stored level has `backorderLimit: null` and `backordered: 1000`.
  - `availableFor` reports `available` as `Infinity`.
  - `listPreorders` includes the product but omits the `backorderLimit` and `left` properties.
  - The same omission applies to a product that is not a preorder and not open to backorder.
  - A product with an unlimited cap can be re-capped. After 3 units are claimed and the cap is set to 4, claiming 2 more fails with `held: false` and `quantityAvailable: 1`.
- `describe('a closed backorder cap')` asserts that:
  - A cap of `0` refuses a claim with `held: false` and `quantityAvailable: 0`.
  - A level whose `backorderLimit` field has been removed refuses a claim (`held: false`).

## Relationships
- `src/modules/inventory/services/index.ts`: supplies `inventoryService`. The tests call `setBackorderLimit`, `reserveForOrder`, `availableFor` and `listPreorders`.
- `src/modules/inventory/repository.ts`: supplies `stockLevelRepository`, whose `findByProductId` is used to check the persisted `backorderLimit` and `backordered`.
- `src/modules/inventory/model.ts`: supplies `stockLevelModel`. Its raw driver collection is used with `$unset` to remove `backorderLimit` from a document.
- `src/modules/products/tests/factories.ts`: supplies `createProduct` for building test products.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`, which sets up the DB lifecycle.

## Notes
- The missing-field test goes through the raw driver because the Mongoose schema would restore its default value.
- `listPreorders` tests assume the product is the only one in the DB (`items` has length 1, or `items[0]` is the product), which depends on `setupTestDb` isolating each test.
- `orderCounter` is module-scoped and never reset, so order ids stay unique within the file.
