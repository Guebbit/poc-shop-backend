---
source: src/modules/cart/tests/integration/service.test.ts
source_sha256: d3b87bbe1750735b75f32b6321b6e44784a8cae6eaa0f902abde8dc631bdf624
context_sha256: 2b7b8ca35d09c86d722ee150dac54935091e5bfe9eb5672f289ec779621b88b3
generated_at: 2026-12-14T12:26:01.208262+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/service.test.ts

## Purpose
Integration tests for the cart service (`src/modules/cart/services/`), run against a real Mongo database via `setupTestDb()`. The header names the highest-risk seam as `set` vs `add`. Both share one private `upsertCartItem` and differ only by `$set` vs `$inc` on one repository line, so a collapsed mutation would silently multiply or drop a user's quantity. The suite also pins the cart view's over-serialization guard. It also pins that a cart is a per-user document with no per-line `_id`. Real Mongo is used because the behavior lives in `cartRepository.upsertLine`'s guarded writes, which a mock can't exercise.

## Key elements
- **`jest.mock('@infrastructure/adapters/mailer')`**: replaces `enqueueEmail` with a mock (`mockEnqueueEmail`). Tests assert that a confirmation was dispatched, not what the email says. The copy is pinned by the mailer template suite.
- **`mailQueued()`**: uses `eventually` and `settleOutboxNudges` to wait until `enqueueEmail` has been called. Mail sent from outbox-event listeners is delivered after the commit.
- **`EMPTY_CART`**: the expected response for a user with no cart. It has no items, zeroed summary strings in EUR, `checkoutable: false`, and `shipping: { required: false, options: [] }`.
- **`storedQuantity(userId, productId)`**: reads the persisted quantity through `cartRepository.findByUserId`, so assertions go through Mongo.
- **`atDefault` / `atHardCap`**: wrap a body in `withEnvironmentOverrides` to set `NODE_CART_LINE_MAX_QUANTITY` to `'10'` (the shipped default) or `'999'` (the contract's hard cap). This keeps a developer's `.env` from affecting results.
- **`giveUserAnAddress`**: creates a default address through `addressService`. Checkout requires one for `standard`/`express` shipping.
- **`buyerReadyToCheckOut`**: creates a user with an address, one product in the cart, and `pickup` shipping, so that only a hold can refuse checkout.
- **`onHoldAtTheCap`**: builds on `buyerReadyToCheckOut`. It adds two pending card orders and a moderator-set purchase hold via `orderService.setPurchaseHold`.
- **Describe blocks visible**:
  - `cart storage`: no document until the first write, creation on first add, `createdAt` stamped on the upsert-created cart, a line stored as `{ productId, quantity }` with no `_id`, exactly one cart per user, and `updatedAt` refreshed on writes.
  - `get`: an empty list for a new or nonexistent user, the populated `product` on each line, and the product id kept with `product: null` when the product was deleted.
  - `getForBadge`: drops the populated product. Each line is exactly `productId`, `quantity`, `availability`, `quantityAvailable` and `canIncrease`, in that key order. The remaining cases are not covered here.

## Relationships
- `@modules/cart/services` (`cartService`): the main subject. The tests call `setItemById`, `addItemById`, `get` and `getForBadge`.
- `@modules/cart/repository` (`cartRepository`): used for direct reads (`findByUserId`, `count`) and setup (`setShippingMethod`). It is the persistence layer the tests inspect.
- `@modules/cart/module` (`cartModule`): imported, together with `registerModules` from `@kernel/registry` and `registerCheckoutModules` from `@tests/checkout-modules`, for module registration in the tests.
- `@infrastructure/adapters/mailer`: mocked, as described above.
- `@kernel/outbox` (`settleOutboxNudges`) and `@kernel/events` (`resetDomainEvents`, `emitDomainEvent`): used for outbox and domain-event flows. `PRODUCT_DELETED` comes from `@modules/products`.
- `@modules/addresses` (`addressService`): creates the default address that checkout needs.
- `@modules/orders` (`orderService`) and `@modules/orders/tests/factories` (`createOrder`, `createPurchaseHold`, `toOrderItem`, `countOrders`, `findOrder`): set up orders and purchase holds for the checkout scenarios.
- `@infrastructure/adapters/logger` (`logger`) and `@infrastructure/i18n` (`t`): imported for use in later assertions. Their uses are not shown in the visible portion.
- Test utilities and factories from `@tests/*`, `@modules/users/tests/factories` and `@modules/products/tests/factories`: these supply test infrastructure and data builders such as `createUser` and `createProduct`.

## Notes
- The `mockEnqueueEmail` mock and `mailQueued` helper are defined above the remaining imports. `jest.mock` is hoisted, so the mock applies regardless.
- An absent cart document and an empty cart are the same state. Nothing creates a placeholder cart, and reads for a nonexistent user return an empty result rather than throwing.
- The `CartItem` and `CartResponseItem` schemas are `additionalProperties: false`. The tests treat an extra key, such as a subdocument `_id` or the populated `product` on the badge view, as a contract violation.
- `get` deliberately carries the populated product, because it prices the cart. `getForBadge` must not.
