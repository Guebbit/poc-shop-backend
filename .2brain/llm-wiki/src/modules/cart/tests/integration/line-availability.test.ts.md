---
source: src/modules/cart/tests/integration/line-availability.test.ts
source_sha256: 58db975553387fa11028c6286e63a2c2533bc8c171f07046831fc7ee9442a227
context_sha256: 4e97d6b5df115f801e7ad2f080c8c11c4e7785a41879b87dfb0a4470804ef80a
generated_at: 2026-12-14T12:24:26.521725+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/line-availability.test.ts

## Purpose
Integration tests for how the cart reports and handles product states. A hidden product (`active: false`) or an off-sale product (`purchasable: false`) keeps its existing cart line, which reads `out_of_stock` with nothing to buy. Checkout refuses each state for its own reason, and a new add or merge of an off-sale product is clamped to nothing. Nothing here removes a line; only a deletion does. The docs reference is `docs/modules/cart.md#line-availability`.

## Key elements
- **`setupTestDb()` and `beforeEach`**: set up the test DB, reset domain events, and register the checkout modules with `paymentsModule`.
- **`stockOf(userId)`**: reads `cartService.getForView` and returns the first item's `availability` and `quantityAvailable`, plus `checkoutable`.
- **`heldBy(userId)`**: returns the cart's quantities as a `productId → quantity` map.
- **`edit(id, data)`**: toggles `active` or `purchasable` through `productService.updateById`, the way an admin edit does.
- **`describe('a hidden product (active: false)')`**:
  - The line is kept, reads `out_of_stock` with quantity 0 and `checkoutable: false`, and returns to `in_stock` (quantity 5) on reactivation.
  - A new add returns a 404, so the product is not revealed.
  - Checkout fails with `CART_PRODUCT_UNAVAILABLE` and status 409.
- **`describe('an off-sale product (purchasable: false)')`**:
  - A new add succeeds with no items and a `MERCHANDISE_OUT_OF_STOCK` warning (`resulting: 0`).
  - An existing line is kept and reads `out_of_stock` until the product is back on sale.
  - Checkout fails with 409 `CART_INSUFFICIENT_STOCK`, with `quantityAvailable: 0` in `details.lines`.
  - A refused checkout leaves the cart line unchanged.
- **`describe('merge, by product state')`**: spies on `CART_MERGE_REFUSED` with a `jest.fn`.
  - An off-sale product adds nothing and returns a `MERCHANDISE_OUT_OF_STOCK` warning. The event is not announced.
  - A hidden product adds nothing, and its line has `reason: 'removed'`. There is no `warnings` and the event is announced once.

## Relationships
- **`cartService`** (`src/modules/cart/services/index.ts`): the code under test. It is called through `getForView`, `addItemById`, `orderConfirm` and `merge`.
- **`cartRepository`** (`src/modules/cart/repository.ts`): `setShippingMethod` with `'pickup'` prepares carts for checkout.
- **`CART_MERGE_REFUSED`** (`src/modules/cart/events.ts`) with `onDomainEvent` / `resetDomainEvents` (`src/kernel/events.ts`): used to observe and reset event announcements.
- **`productService`** (`src/modules/products/index.ts`) and **`createProduct`** (`src/modules/products/tests/factories.ts`): flip product flags and create products.
- **`createUser`** (`src/modules/users/tests/factories.ts`) and **`giveAddress`** (`src/modules/addresses/tests/factories.ts`): provide users and addresses that checkout needs.
- **`tests/support/setup-test-db.ts`, `tests/support/callers.ts` (`testCallerContext`), `tests/support/checkout-modules.ts` and `src/modules/payments/module.ts`**: provide the DB, caller context and checkout module registration.

## Notes
- Hidden and off-sale products give different outcomes on every path. Adds to a hidden product return a 404 and checkout returns `CART_PRODUCT_UNAVAILABLE`. For an off-sale product, adds and merges produce a stock warning and checkout returns `CART_INSUFFICIENT_STOCK`.
- In merge, only the hidden case announces `CART_MERGE_REFUSED`.
- Checkout refusals are a 409 on every path. A comment in the test notes that the pre-flight and the write-side refusal say the same thing.
