---
source: src/modules/cart/tests/integration/line-availability.test.ts
source_sha256: a9fdadd580b0428641ac70f41fe90a8dd5d1ff4ce439a9621aae40afca0bc493
context_sha256: 90f087a45953c2f6a888ce909223920053919c7573deb2e41227a35b978bef32
generated_at: 2026-12-19T11:25:45.493987+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/line-availability.test.ts

## Purpose
Integration tests for how the cart reports and handles product states. A hidden product (`active: false`) or an off-sale product (`purchasable: false`) keeps its existing cart line, and the line reads `out_of_stock` with nothing to buy. Checkout refuses each state for its own reason. A new add or merge of an off-sale product is clamped to nothing. Nothing here removes a line; only a deletion does. The module header links to `docs/modules/cart.md#line-availability`.

## Key elements
- **Setup**: `setupTestDb()`, `seedStartingRates` before each test, `resetDomainEvents()`, and `registerCheckoutModules([paymentsModule])`.
- **`stockOf(userId)`**: reads `cartService.getForView` and returns the first line's `availability` and `quantityAvailable`, plus `checkoutable`.
- **`heldBy(userId)`**: returns the cart's quantities as a `productId → quantity` map.
- **`edit(id, data)`**: flips `active` or `purchasable` through `productService.updateById`, as an admin edit would.
- **`describe('a hidden product')`**
  - A line is kept and reads `out_of_stock` with quantity 0 and `checkoutable: false`. It returns to `in_stock` (quantity 5) on reactivation.
  - A new add returns 404, so the product isn't revealed.
  - Checkout fails with `CART_PRODUCT_UNAVAILABLE` and status 409. The code notes the pre-flight and the write-side refusal agree on 409.
- **`describe('an off-sale product')`**
  - A new add succeeds with no items and a `MERCHANDISE_OUT_OF_STOCK` warning (`requested`, `resulting: 0`).
  - An existing line is kept and reads out of stock, then returns to `in_stock` when `purchasable` is set back to true.
  - Checkout returns 409 `CART_INSUFFICIENT_STOCK`, with `details.lines` listing `productId`, `title`, `requested` and `quantityAvailable: 0`.
  - A refused checkout leaves the cart line unchanged (quantity 1).
- **`describe('merge, by product state')`**: spies on `CART_MERGE_REFUSED` via `onDomainEvent`.
  - Merging an off-sale product adds nothing and returns a `MERCHANDISE_OUT_OF_STOCK` warning. No event is announced.
  - Merging a hidden product adds nothing, returns the line with `reason: 'removed'` and no `warnings`, and announces the event once.

## Relationships
- Exercises `cartService` (`getForView`, `addItemById`, `orderConfirm`, `merge`) from `src/modules/cart/services/index.ts`.
- Imports `cartRepository` from `src/modules/cart/repository.ts` and uses it to set the shipping method before checkout.
- Uses `CART_MERGE_REFUSED` from `src/modules/cart/events.ts`, with `onDomainEvent` and `resetDomainEvents` from `src/kernel/events.ts`.
- Uses `productService` from `src/modules/products` to change product flags.
- Uses the factories `createProduct`, `createUser`, `giveAddress` and `seedStartingRates` from the products, users, addresses and tax-rules test factories.
- Uses `setupTestDb`, `testCallerContext` and `registerCheckoutModules` from `tests/support`. It registers `src/modules/payments/module.ts` as the checkout module.

## Notes
- Hidden and off-sale products are deliberately distinguished by error code: `CART_PRODUCT_UNAVAILABLE` for hidden, `CART_INSUFFICIENT_STOCK` for off-sale.
- On merge, hidden and off-sale products behave differently. Hidden products get `reason: 'removed'` and fire the refusal event. Off-sale products get a stock warning and fire no event.
- Checkout tests set the shipping method to `'pickup'` and give the user an address before calling `orderConfirm`.
