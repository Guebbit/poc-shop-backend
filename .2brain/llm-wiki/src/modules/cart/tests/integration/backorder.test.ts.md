---
source: src/modules/cart/tests/integration/backorder.test.ts
source_sha256: cf13a49fe7cad787611c1588c682ba1060ef6879973c4ff270d70653dfd84661
context_sha256: 93195c909f21b810f05a9b9743a63e369605321527b86d7cd0134ebf04a61d5e
generated_at: 2026-12-14T12:23:05.372208+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/backorder.test.ts

## Purpose
Integration tests for how the cart handles backorderable products. They cover three things. The first is how a cart line reports stock (shelf units, backordered units, and the cap). The second is how adds are clamped to shelf plus backorder room. The third is how checkout (`orderConfirm`) takes shelf units, claims the rest against the cap, and freezes the owed quantity and promise date on the order. The file header references `docs/modules/cart.md#line-availability`.

## Key elements
- `setupTestDb()` and a `beforeEach` that calls `resetDomainEvents()` and `registerCheckoutModules([paymentsModule])`.
- `DAY_MS`: milliseconds per day, used for restock and promise dates.
- `backorderProduct(onHand, limit, restockInDays?)`: creates a product with `allowBackorder: true` and an optional restock date. It then sets the backorder limit through `inventoryService.setBackorderLimit`. A `null` limit means uncapped.
- `lineStockOf(userId)`: reads the cart via `cartService.getForView` and returns `quantity`, `availability`, `quantityAvailable` and `quantityBackordered` for the first line.
- `shopperWith(productId, quantity)`: creates a user with an address, adds the item, and sets the shipping method to `'pickup'` via `cartRepository.setShippingMethod`.
- `describe('a backorder line')` covers these cases:
  - The shelf covers the quantity: `in_stock`, no backordered units, `quantityAvailable` = shelf + cap.
  - Units past the shelf are counted as `quantityBackordered`.
  - An empty shelf gives availability `backorder` with the whole line owed.
  - An uncapped backorder accepts any quantity and has no `quantityAvailable`.
  - An add is clamped to shelf plus cap, with a `MERCHANDISE_NOT_ENOUGH_STOCK` warning.
  - An empty shelf with a closed cap adds nothing and warns `MERCHANDISE_OUT_OF_STOCK`.
- `describe('checking out a backorder')` covers these cases:
  - Shelf units are reserved, and `backorderedQuantity`, `promisedAt` and `promiseDated` are frozen on the line. The inventory level then shows `reserved`, `available` and `backordered` as expected.
  - With no restock date, the promise is 30 days out and `promiseDated` is `false`.
  - On the wire (`toJSON`), `promisedAt` is a `YYYY-MM-DD` shop day, including for the 30-day default.
  - Nothing is frozen when the shelf covers the whole line.
  - If shelf plus cap can no longer cover the basket, checkout returns 409 with per-line details, and no stock is held.

## Relationships
- `@modules/cart/services` (`cartService`): `addItemById`, `getForView` and `orderConfirm` are the code under test.
- `cartRepository` (`src/modules/cart/repository.ts`): used only to set the shipping method.
- `inventoryService` (`@modules/inventory`): sets backorder limits and lists levels to assert reservations. `forceStockLevel` (`src/modules/inventory/tests/factories.ts`) simulates a sale after the add.
- `shopDayOf` (`@modules/shop`): computes the expected wire-format promise day.
- `paymentsModule` and `registerCheckoutModules` (`tests/support/checkout-modules.ts`): register the modules checkout needs.
- `resetDomainEvents` (`src/kernel/events.ts`): clears domain events between tests.
- `setupTestDb` and `testCallerContext` (`tests/support/`): provide the database and the caller context.
- The users, products and addresses test factories (`createUser`, `createProduct`, `giveAddress`) provide the fixtures.

## Notes
- The backorder allowance is stored on the inventory level, not the product. That is why `setBackorderLimit` is called separately after `createProduct`.
- A `null` limit (uncapped) is distinct from `0` (closed). The tests assert that "no limit is not nothing".
- The 30-day promise assertions use the wall-clock `Date.now()`. They have a 1-second upper tolerance.
- The refusal test lowers stock and the cap after the add, to simulate drift between add and checkout.
