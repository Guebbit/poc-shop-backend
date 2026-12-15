---
source: src/modules/cart/tests/integration/preorder.test.ts
source_sha256: 71806e2d558aae4a38fda987798b1a7dd9f55b7445916f0c91adfac47b71d708
context_sha256: 7e51b0717d73c338ae1479eed7a9a8ed3c96bf0f8c31ddebbd437d2884070138
generated_at: 2026-12-14T12:25:25.786613+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/preorder.test.ts

## Purpose
Integration tests for how the cart treats preorder products (products with a future release date and a backorder allowance). The tests cover how a cart line reads, how adds are clamped, and how checkout (`orderConfirm`) claims the allowance and freezes the preorder promise on the order line. The file's module doc links to `docs/modules/cart.md#line-availability`.

## Key elements
- `setupTestDb()` and a `beforeEach` that calls `resetDomainEvents()` and `registerCheckoutModules([paymentsModule])`.
- `nextMonth()` returns an ISO release date 30 days ahead.
- `preorderProduct(limit, onHand = 0)` creates a product with a future release date and sets its backorder limit through `inventoryService.setBackorderLimit`.
- `lineStockOf(userId)` reads the first line of `cartService.getForView` and returns `quantity`, `availability`, `quantityAvailable` and `quantityBackordered`.
- `shopperWith(productId, quantity, email?)` creates a user with an address and the product in their cart, and sets the shipping method to `pickup`.
- `describe('a preorder line')` covers these cases:
  - A preorder line reads `preorder`, with `quantityAvailable` equal to the allowance and `quantityBackordered` equal to the full quantity.
  - If the allowance is later set to 0, the line reads `out_of_stock` with `quantityBackordered` undefined.
  - An add is clamped to the remaining allowance, with a `MERCHANDISE_NOT_ENOUGH_STOCK` warning.
  - With an allowance of 0, nothing is added, even with 50 on the shelf. The warning is `MERCHANDISE_OUT_OF_STOCK`.
  - Once the release date has passed, the line reads `in_stock` against shelf stock.
- `describe('checking out a preorder')` covers these cases:
  - Checkout holds the allowance (`backordered` 2, `held` 2, `paid` 0, `left` 3 via `inventoryService.listPreorders`), leaves the shelf at 0, and sets `product.preorder` and `releaseDate` on the order line.
  - A second shopper whose line no longer fits gets a 409 `CART_INSUFFICIENT_STOCK` with the offending line in `details.lines`.
  - A basket mixing a preorder with in-stock goods succeeds. The preorder line is marked `preorder: true`, and the ordinary line is undefined and decrements the shelf.
  - The `preorder: true` flag stays on the order line after the release date passes.

## Relationships
- **Cart:** `cartService` (`../../services`) is the code under test, through `addItemById`, `getForView` and `orderConfirm`. `cartRepository` (`../../repository`) is used only to call `setShippingMethod`.
- **Inventory:** `inventoryService` sets backorder limits and is used to check allowance and shelf state (`listPreorders`, `availableFor`).
- **Products:** `createProduct` (`products/tests/factories`) builds test products. The `productService` import from `@modules/products` is used to move the release date into the past.
- **Shop:** `shopDayOf` formats the past release date.
- **Users and addresses:** `createUser` and `giveAddress` come from the users and addresses test factories.
- **Test support and kernel:** `setupTestDb`, `testCallerContext` and `registerCheckoutModules` come from `@tests/*` (`tests/support/callers.ts` and `tests/support/checkout-modules.ts` are among them). `paymentsModule` is registered for checkout. `resetDomainEvents` from `@kernel/events` resets event state between tests.

## Notes
- Several tests set up state in an order that matters. In the "allowance is full" test, both shoppers add to the cart while there is room, and the first checkout then fills the allowance. In the "allowance closed" test, the limit is set to 0 after the add.
- `releaseDate` is created as an ISO string but updated through `shopDayOf(...)`.
