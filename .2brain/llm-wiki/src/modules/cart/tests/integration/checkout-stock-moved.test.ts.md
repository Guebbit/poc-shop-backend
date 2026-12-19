---
source: src/modules/cart/tests/integration/checkout-stock-moved.test.ts
source_sha256: 83e64ebbd7ba843b520b6e5f795a3cc18324da5f5ef4040af62d472d3942d5f8
context_sha256: 5b8fa96b88fbd70223171b892ae31e638939dcd9c4705f4bfe225e266de7c767
generated_at: 2026-12-19T11:25:13.902027+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/checkout-stock-moved.test.ts

## Purpose
Integration test suite verifying checkout behaves correctly when stock changes after a line was added to the cart (for example another buyer or a staff adjustment). It confirms that the checkout pre-flight and the hold (`reserveForOrder`) read the `stocklevels` ledger, so out-of-band changes neither oversell nor falsely refuse.

## Key elements
- `shopperBuyingThree(onHand)`: helper that creates a user with an address, creates a product with the given `onHand`, adds 3 units to the cart via `cartService.addItemById`, and sets shipping to `'pickup'`. It returns `{ user, product }`.
- `levelOf(productId)`: helper that reads `onHand` and `reserved` from `stocklevels` through `stockLevelRepository.findByProductId`.
- `describe('the level moves after the line was added to the cart')` has four tests. Each one forces the level with `forceStockLevel(productId, onHand, reserved)` and then calls `cartService.orderConfirm`:
  - Level forced to 2 on hand, 0 reserved: checkout fails with `CART_INSUFFICIENT_STOCK`. No order is created, and the level stays `{ onHand: 2, reserved: 0 }`.
  - Same refusal: `errors[0].details` lists the blocking line with `productId`, `title`, `requested: 3` and `quantityAvailable: 2`.
  - Level forced to 3 on hand, 0 reserved: checkout succeeds, and the level becomes `{ onHand: 3, reserved: 3 }`.
  - Level forced to 10 on hand, 8 reserved: checkout fails and the level is unchanged. Units already held by other buyers are not sold.
- Top-level setup: `setupTestDb()`, `beforeEach(seedStartingRates)`, and a `beforeEach` that calls `resetDomainEvents()` and `registerCheckoutModules()`.

## Relationships
- `cartService` (`src/modules/cart/services/index.ts`): the system under test, via `addItemById` and `orderConfirm`.
- `cartRepository` (`src/modules/cart/repository.ts`): `setShippingMethod` sets up the cart.
- Inventory: `forceStockLevel` and `stockLevelRepository` come from `src/modules/inventory/tests/factories.ts`. `src/modules/inventory/repository.ts` is listed as a neighbor, but this file does not import it directly.
- Factories: `createProduct` (products), `createUser` (users), `giveAddress` (addresses), `countOrders` (orders) and `seedStartingRates` (tax-rules).
- `resetDomainEvents` (`src/kernel/events.ts`): clears event registrations between tests.
- Test support: `registerCheckoutModules` (`tests/support/checkout-modules.ts`) wires up the modules checkout needs. `setupTestDb` (`tests/support/setup-test-db.ts`) sets up the database. `testCallerContext` (`tests/support/callers.ts`) is the caller context passed to `orderConfirm`.

## Notes
- The cart is built with 10 units on hand, and the level is then overwritten, so the cart contents and the ledger deliberately disagree.
- `orderConfirm` returns a result object with `success` and `errors` rather than throwing. The tests assert on `result.success` and `errors[0]`.
