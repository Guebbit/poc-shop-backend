---
source: src/modules/cart/tests/integration/stock-flag.test.ts
source_sha256: e19636fdd553d36da1d936f0d44913021da7b532fc3249bc0dab0f2d219ea838
context_sha256: c83157bf0f7ea5b77b759fc6bb6ecfba2eda398a11c7d42e155a9afa5de00794
generated_at: 2026-12-19T11:27:03.694328+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/stock-flag.test.ts

## Purpose
Integration tests for the stock answer carried by each cart line in the cart view (`cartService.getForView`). They check that every line reports `availability`, `quantityAvailable` and `canIncrease`, using the same words and numbers as `GET /products/{id}/availability`. The numbers come from the stock ledger and the catalogue. A cart reserves nothing, so a line can hold more than what is available after a sale. The file's header links to `docs/modules/cart.md#line-availability`.

## Key elements
- **Setup:** `setupTestDb()` and `beforeEach(seedStartingRates)` seed the tax rates. A `beforeEach` calls `overrideEnvironment({ NODE_CART_LINE_MAX_QUANTITY: '999' })` and an `afterEach` calls `resetEnvironmentOverrides()`. The override lifts the shop's lower default so lines can fill up to the contract's 999 ceiling.
- **`lineOf(userId)`:** a helper that returns the first item of the user's cart view.
- **Test cases** in `describe('GET /cart’s line stock answer')`:
  - A line below the shelf count is `in_stock`, reports `quantityAvailable` equal to the shelf, and has `canIncrease: true`.
  - A line equal to the shelf count has `canIncrease: false`, and the cart is still `checkoutable`.
  - A line above the available number after an `inventoryService.adjust` of -2 has `canIncrease: false` and the cart is not `checkoutable`.
  - A sold-out line is `out_of_stock` with `quantityAvailable` 0.
  - Units held by another confirmed order are not counted as available. A buyer confirms an order for 6 of 10, then a second shopper sees `quantityAvailable: 4`.
  - A soft-removed product (`removeById(..., false)`) gives `out_of_stock` and 0. The test clears the event listeners first so the cleanup that would pull the line out of carts does not run.
  - A hard-deleted product (`removeById(..., true)`) gives `out_of_stock`, 0, and a cart that is not `checkoutable`.
  - Each line in one cart gets its own answer. Two products with 50 and 3 on hand give `[50, 3]`.

## Relationships
- **Cart:** `cartService` (`../../services`) is the subject under test. It supplies `addItemById`, `getForView` and `orderConfirm`. `cartRepository` (`../../repository`) is used to call `setShippingMethod('pickup')` before the order is confirmed.
- **Inventory and products:** `inventoryService` (`modules/inventory`) is used to adjust stock, and `productService` (`modules/products`) is used to remove or delete a product.
- **Test factories:** `createUser`, `createProduct({ onHand })`, `giveAddress` and `seedStartingRates` come from the users, products, addresses and tax-rules factories.
- **Test support:** `testCallerContext` comes from `tests/support/callers.ts`. `registerCheckoutModules([paymentsModule])` comes from `tests/support/checkout-modules.ts`, with `paymentsModule` imported from `modules/payments/module`.
- **Infrastructure and kernel:** `overrideEnvironment` and `resetEnvironmentOverrides` come from `infrastructure/config/store`. `resetDomainEvents` comes from `kernel/events`.

## Notes
- `resetDomainEvents()` is used to control side effects. In the removal tests it stops the cart cleanup from running. In the order test it is called before `registerCheckoutModules([paymentsModule])`, which registers only the payments module's checkout listeners.
- The `@tests/...` import aliases map to the `tests/support/` files (`callers`, `checkout-modules`). `@tests/setup-test-db` is not among the listed neighbors.
