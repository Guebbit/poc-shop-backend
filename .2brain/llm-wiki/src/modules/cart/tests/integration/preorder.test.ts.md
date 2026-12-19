---
source: src/modules/cart/tests/integration/preorder.test.ts
source_sha256: 33904546f44bbf76e1cbe10498847d906e6df566456ee88a4795aed6fe492deb
context_sha256: 7130274453f6bc77b05dd9b40ce1ffd8de24dedca93d6b00c857df6d719617da
generated_at: 2026-12-19T11:26:19.075676+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/preorder.test.ts

## Purpose
Integration tests for how the cart treats preorder products. They cover how a preorder line is reported (availability, quantities, shipping later), how adds are clamped to the remaining backorder allowance, and what checkout does. At checkout the allowance is held, the preorder promise is frozen on the order line, and a basket mixing preorder and ordinary goods is accepted. The file's module doc refers to `docs/modules/cart.md#line-availability`.

## Key elements
- **Setup:** `setupTestDb()`, plus a `beforeEach` that seeds tax rates (`seedStartingRates`). A second `beforeEach` resets domain events (`resetDomainEvents`) and registers the checkout modules with `paymentsModule`.
- **`nextMonth()`:** returns an ISO release date 30 days ahead.
- **`preorderProduct(limit, onHand = 0)`:** creates a product with a future release date, then sets its backorder limit via `inventoryService.setBackorderLimit`.
- **`lineStockOf(userId)`:** reads the cart through `cartService.getForView` and returns the first line's `quantity`, `availability`, `quantityAvailable` and `quantityBackordered`.
- **`shopperWith(productId, quantity, email?)`:** creates a user with an address and the product in their cart, and sets the shipping method to `'pickup'`. This leaves the user ready to check out.
- **`describe('a preorder line')`:**
  - A preorder line reads `preorder`, with `quantityAvailable` equal to the allowance and every unit backordered.
  - If the allowance is later set to 0, the line reads `out_of_stock`.
  - Adding more than the allowance leaves clamps the quantity and returns a `MERCHANDISE_NOT_ENOUGH_STOCK` warning.
  - An allowance of 0 adds nothing, even with 50 on the shelf, and returns a `MERCHANDISE_OUT_OF_STOCK` warning.
  - Once the release date has passed, the line goes back to `in_stock`.
- **`describe('checking out a preorder')`:**
  - Checkout claims the allowance (`backordered`, `held`, `paid`, `left` as seen in `listPreorders`), leaves shelf availability at 0, and sets `product.preorder` and `releaseDate` on the order line.
  - A second shopper whose line no longer fits is refused with a 409 `CART_INSUFFICIENT_STOCK`, which names the line with `quantityAvailable: 0`.
  - A mixed basket succeeds. Only the preorder line is frozen with `preorder: true`, and the ordinary product's shelf availability drops to 2.
  - The frozen `preorder` flag stays `true` on the placed order after the release date passes.

## Relationships
- **Cart:** exercises `cartService` (`addItemById`, `getForView`, `orderConfirm`) from `../../services`. The `cartRepository` import from `../../repository` is used to set the shipping method to pickup.
- **Inventory:** uses `inventoryService` for `setBackorderLimit`, `listPreorders` and `availableFor`.
- **Products:** `productService` from `@modules/products` is used to move the release date. `createProduct` comes from the products factories.
- **Shop:** `shopDayOf` from `@modules/shop` formats the past release date.
- **Payments and events:** `paymentsModule` is registered through `registerCheckoutModules`, and `resetDomainEvents` from `@kernel/events` clears events between tests.
- **Test support:** the factories for users (`createUser`), addresses (`giveAddress`) and tax rules (`seedStartingRates`), plus `testCallerContext` from `@tests/callers`.

## Notes
- The `@tests/*` imports (`setup-test-db`, `callers`, `checkout-modules`) are path aliases.
- The latecomer test adds to the cart while the allowance still has room. Another checkout then fills the allowance before the latecomer checks out.
- Checkout calls pass `undefined` as the third argument to `orderConfirm`.
