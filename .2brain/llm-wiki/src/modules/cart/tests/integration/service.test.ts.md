---
source: src/modules/cart/tests/integration/service.test.ts
source_sha256: d2cf54fa96df925d97f4d12437d3a46da9002f4228e6255fc9b72ef7b51f81ec
context_sha256: 2b7b8ca35d09c86d722ee150dac54935091e5bfe9eb5672f289ec779621b88b3
generated_at: 2026-12-19T11:26:46.650944+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/service.test.ts

## Purpose
Integration tests for the cart service (`src/modules/cart/services/`), run against a real Mongo instance via `setupTestDb`. Its main concern is the `set` vs `add` seam. Both share one private `upsertCartItem` and differ only in `$set` vs `$inc` on a single repository line, so a collapsed mutation would silently multiply or drop a user's quantity. It also pins the over-serialization guard on the cart view and the storage shape: one cart document per user, with no per-line `_id`.

## Key elements
- **`setupTestDb()` / `beforeEach(seedStartingRates)`**: set up the test database and seed tax rates before each case.
- **`jest.mock('@infrastructure/adapters/mailer')`**: replaces `enqueueEmail` with `mockEnqueueEmail`. Tests assert which mail was enqueued, not its copy.
- **`mailQueued`**: waits, using `eventually` and `settleOutboxNudges`, for a mail queued from an outbox-event listener after commit.
- **`EMPTY_CART`**: the expected `getForBadge` response for a user with no cart. It has empty items, a zeroed `summary` in EUR, `checkoutable: false`, and `shipping: { required: false, options: [] }`.
- **`storedQuantity(userId, productId)`**: reads the persisted quantity through `cartRepository.findByUserId`.
- **`atDefault` / `atHardCap`**: wrap a body in `withEnvironmentOverrides` to pin `NODE_CART_LINE_MAX_QUANTITY` to `'10'` or `'999'`.
- **`giveUserAnAddress`**: creates a default address through `addressService`, because `standard`/`express` shipping requires one.
- **`buyerReadyToCheckOut`**: builds a user with an address, a product line, and `pickup` shipping.
- **`onHoldAtTheCap`**: builds a ready buyer with two pending card orders and a moderator-set purchase hold.
- **Suites visible in this excerpt**:
  - `cart storage`: no document before the first write, `createdAt` set on upsert, lines stored as `{ productId, quantity }` with no `_id`, one cart per user, `updatedAt` refreshed on write.
  - `get`: empty list for a new or missing user, populated product on each line, and the product id kept (with `product: null`) after the product is deleted.
  - `getForBadge`: drops the populated product from each line. Each line is exactly `productId`, `quantity`, `availability`, `quantityAvailable` and `canIncrease`, because `CartResponseItem` is `additionalProperties:false`.

## Relationships
- **`@modules/cart/services` (`cartService`)** and **`@modules/cart/repository` (`cartRepository`)**: the units under test. Methods used include `setItemById`, `addItemById`, `get`, `getForBadge`, `findByUserId`, `count` and `setShippingMethod`.
- **`@modules/cart/module`**: imported as `cartModule`.
- **`@modules/addresses` (`addressService`)**: creates the default address checkout needs.
- **`@modules/orders` (`orderService`)** and **`@modules/orders/tests/factories`**: `createOrder`, `toOrderItem`, `createPurchaseHold`, `countOrders` and `findOrder` build order and hold scenarios. `setPurchaseHold` is called with a moderator context.
- **`@infrastructure/adapters/mailer`**: mocked, so the tests can check that confirmation mail was dispatched.
- **`@infrastructure/adapters/logger`**: imported as `logger`.
- **`@infrastructure/i18n`**: imported as `t`.
- **`@kernel/registry`, `@kernel/events`, `@kernel/outbox`**: `registerModules`, `resetDomainEvents` and `emitDomainEvent` wire modules and events. `settleOutboxNudges` flushes outbox delivery.
- **`@modules/products`**: imports `PRODUCT_DELETED`, `productService`, and the product factories.
- **Test helpers**: `@tests/*` modules supply callers, ids, responses, `eventually` and checkout module registration.

## Notes
- Cart absence and an empty cart are treated as the same state. No placeholder document is created.
- The cart is created by an upsert, not `create()`, so the `createdAt` test checks that `timestamps` applies on the insert branch.
- `get` returns an empty list for a missing user instead of throwing.
- The per-line quantity ceiling is pinned in tests so a developer's `.env` cannot change the results.
