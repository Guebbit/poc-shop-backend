---
source: src/modules/cart/tests/integration/stock-flag.test.ts
source_sha256: 5805d3df375139e1e6484dca51bf705981e05c973552b942d1953630731e5cce
context_sha256: 0eb65041f8d6cb97dae9f023a3b48680fa8edc6059c7457823ac780637cfbe4f
generated_at: 2026-12-14T12:26:14.693127+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/stock-flag.test.ts

## Purpose
Integration tests for the per-line stock answer in the cart view (`cartService.getForView`). Each cart line carries `availability`, `quantityAvailable` and `canIncrease`, matching `GET /products/{id}/availability`. The tests also check the cart-level `checkoutable` flag. A cart reserves nothing, so a line can exceed the available number after a sale.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `beforeEach` / `afterEach`: override `NODE_CART_LINE_MAX_QUANTITY` to `'999'`, then reset the overrides. This lifts the shop's lower default so lines can reach the contract ceiling.
- `lineOf(userId)`: helper that returns the first item of `getForView`.
- `describe('GET /cart’s line stock answer')` covers these cases:
  - Stock on hand shows as `quantityAvailable`, and the line may grow up to it (`canIncrease: true`).
  - A line equal to the number can't increase but is still `checkoutable`.
  - After a sale (a negative stock adjustment), a line above the number has `canIncrease: false` and the cart is not `checkoutable`.
  - A sold-out line is `out_of_stock` with `quantityAvailable` 0.
  - Units held by another confirmed order are not counted as for sale. A buyer orders 6 of 10 via `orderConfirm`, and a second shopper sees 4.
  - A product removed (soft, or hard-deleted) reads as `out_of_stock` with 0. The hard-delete case also makes the cart not `checkoutable`.
  - Multiple lines are answered independently: `[50, 3]`.

## Relationships
- **Cart**: uses `cartService` (`addItemById`, `getForView`, `orderConfirm`) from `../../services`, and `cartRepository` from `../../repository` to set the buyer's shipping method to `'pickup'` before ordering.
- **Inventory / products**: `inventoryService` (from `@modules/inventory`) is used to adjust stock. `productService` (from `@modules/products`) is used to remove products.
- **Test factories**: `createUser`, `createProduct` (with `onHand`) and `giveAddress` come from the users, products and addresses test factories.
- **Test support**: `setupTestDb`, `testCallerContext` and `registerCheckoutModules` come from `@tests/*`. `registerCheckoutModules` is called with `paymentsModule` from `@modules/payments/module` for the order-confirm case.
- **Config and events**: `overrideEnvironment` and `resetEnvironmentOverrides` come from the config store. `resetDomainEvents` comes from `@kernel/events`.

## Notes
- `resetDomainEvents()` is called before removing a product so no listeners run. A real removal pulls the line out of every cart, so this keeps the "window before the pull" state that the tests assert on.
- In the order-confirm test, `resetDomainEvents()` runs before `registerCheckoutModules([paymentsModule])`, so only the payments module's listeners are active.
- The doc reference is `docs/modules/cart.md#line-availability`.
