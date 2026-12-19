---
source: src/modules/cart/tests/integration/backorder.test.ts
source_sha256: 9b9aeb977ec8642d32e2540c34dfbd62460cc86b72cd60f16f869890637b162d
context_sha256: ba0bb7d0f02491192a5b323f9ddfe1901eee217af868ce91c86ba8b871045395
generated_at: 2026-12-19T11:24:34.815123+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/backorder.test.ts

## Purpose
Integration tests for how the cart handles backordered products. They cover three stages: what a cart line reports (availability, `quantityAvailable`, `quantityBackordered`), how adds are clamped to the shelf plus the backorder cap, and what checkout (`cartService.orderConfirm`) freezes on the order. The frozen values are the quantity owed and the promised date. The module doc links to `docs/modules/cart.md#line-availability`.

## Key elements
- `backorderProduct(onHand, limit, restockInDays?)` creates a product with `allowBackorder: true` and an optional restock date. It then sets the cap with `inventoryService.setBackorderLimit`. A `null` limit means uncapped.
- `lineStockOf(userId)` reads the first line from `cartService.getForView` and returns `quantity`, `availability`, `quantityAvailable` and `quantityBackordered`.
- `shopperWith(productId, quantity)` creates a user with an address and the product in their cart, and sets the shipping method to `'pickup'`. The user is then ready for checkout.
- `DAY_MS` is the number of milliseconds in a day. It is used for restock dates and the 30-day promise checks.
- `describe('a backorder line')` tests the cart view and the add path:
  - Shelf stock covers the line: `in_stock`, nothing owed.
  - Part of the line is past the shelf: `in_stock` with a `quantityBackordered`.
  - Empty shelf: availability is `backorder`.
  - Uncapped backorder: any quantity is accepted, there is no `quantityAvailable`, and the cart is `checkoutable`.
  - Add clamped to shelf plus cap: the response carries a `MERCHANDISE_NOT_ENOUGH_STOCK` warning.
  - Empty shelf and a cap of 0: nothing is added and the warning is `MERCHANDISE_OUT_OF_STOCK`.
- `describe('checking out a backorder')` tests `orderConfirm`:
  - The order takes the shelf units and freezes `backorderedQuantity` and `promisedAt`. The inventory level shows `reserved`, `available` and `backordered`.
  - With no restock date, the promise is 30 days out and `promiseDated` is `false`.
  - On the wire (`toJSON`), `promisedAt` is a `YYYY-MM-DD` shop day, including for the 30-day default.
  - A line fully covered by the shelf has no `backorderedQuantity` and no `promisedAt`.
  - A basket that the shelf and cap together cannot cover is refused with a 409. The error details list the lines with `requested` and `quantityAvailable`, and nothing is reserved.

## Relationships
- Drives `cartService` (`src/modules/cart/services/index.ts`) for `addItemById`, `getForView` and `orderConfirm`. It also uses `cartRepository` (`src/modules/cart/repository.ts`) directly to set the shipping method to `'pickup'`.
- Uses `inventoryService` (`src/modules/inventory/index.ts`) to set backorder limits and list stock levels. `forceStockLevel` from the inventory test factories forces stock levels to simulate a later sale.
- Test data comes from the factories for products, users, addresses and tax rules (`seedStartingRates`).
- `shopDayOf` from `src/modules/shop/index.ts` is used to compute the expected wire-format date.
- `registerCheckoutModules([paymentsModule])` from `tests/support/checkout-modules.ts` registers the payments module (`src/modules/payments/module.ts`) for checkout. `resetDomainEvents` from `src/kernel/events.ts` clears domain events before each test.
- `setupTestDb` and `testCallerContext` come from the shared test support (`tests/support/callers.ts` provides the caller context).

## Notes
- The backorder allowance is stored on the stock level, not on the product. This is why the helper calls `setBackorderLimit` after creating the product.
- A `null` limit means uncapped, which is different from `0`, a closed cap. The "no limit is not nothing" test covers this.
- The refusal test lowers the stock and the cap after the item is added, to simulate a change between add and checkout.
- The file imports `@tests/*` aliases, which correspond to the `tests/support/*` neighbors.
