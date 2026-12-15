---
source: src/modules/delivery/tests/integration/preorder.test.ts
source_sha256: 934a2be14b6b14a47671877804c9ffdeae2f5b3b9f7af8ce7184e17f3156051f
context_sha256: a6c2ab9868125c78c0cab433c64d27040be538e9979ff44738f97cf2cc5b911b
generated_at: 2026-12-15T06:14:03.626066+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/preorder.test.ts

## Purpose
Integration test for the paid-preorder flow through the delivery module. It checks that grouping reads the release date the order froze, not the live catalogue. It also checks that the fulfillment order waits `on_hold` for stock, and that a receipt which allocates stock releases it through the outbox, whole if the receipt covers everything and split if it is short. It uses real inventory and a real outbox to exercise the seam between the two modules. It references `docs/modules/delivery.md#a-short-stock-delivery`.

## Key elements
- **Setup**: `setupTestDb()` runs once. Before each test, `beforeEach` calls `resetDomainEvents()`, `deliveryModule.subscribe()` and `markDomainEventsWired()`. `afterEach` resets the events again.
- **`DAY` / `inDays(days)`**: build a future release date.
- **`receiveAndSettle(productId, quantity)`**: calls `inventoryService.receive`, then `settleOutboxNudges()` so the outbox delivers the announced events.
- **`describe('grouping a paid preorder')`**:
  - The preorder line is held as `on_hold` with `holdReason: 'awaiting_stock'`. `agreedAt` and `expectedAt` equal the release date the buyer saw. The order's `fulfillment` summary shows `onHold` and `awaitingStock`.
  - A later change to the product's `releaseDate` in the catalogue is ignored, because the order froze its own date.
- **`describe('stock arriving for a paid preorder')`**:
  - A delivery that covers the order releases it whole, so its status becomes `open`.
  - A short delivery splits the order. The arrived units open as a new order and the rest stay `on_hold`. The new order inherits `agreedAt`.
  - If the paid listener never ran, receiving stock creates the fulfillment orders first, then opens them.
  - Calling `releaseAllocated` twice with the same allocation is harmless.
  - A split that loses its race throws `DELIVERY_NOT_RELEASABLE`, and the retry releases the units still held. The test mocks the repository's `claim` once to return `null`.
  - When one order holds the same product for two release dates, the earliest promise is served first. The test hand-builds an order with two frozen lines and uses backorder reserve/commit.

## Relationships
- **`@modules/delivery/tests/factories`**: `paidPreorderOrder` creates the paid preorder, and `fulfillmentOrdersOf` reads the resulting fulfillment orders.
- **`@modules/delivery/module`**: the default export's `subscribe()` wires the delivery listeners.
- **`@modules/delivery/services`**: `deliveryService`, whose `releaseAllocated` is called directly.
- **`@modules/delivery/repository`**: `fulfillmentOrderRepository`, whose `claim` is spied on.
- **`@kernel/events`**: `resetDomainEvents` and `markDomainEventsWired` control event wiring per test.
- **`@kernel/outbox`**: `settleOutboxNudges` flushes outbox events.
- **`@modules/inventory`**: `receive`, `setBackorderLimit`, `reserveForOrder` and `commitForOrder` supply the stock side.
- **`@modules/orders`, `@modules/orders/tests/factories`**: `orderService` reads the stored order's `fulfillment` summary. `createOrder` and `toOrderItem` build the hand-made order in the two-dates test.
- **`@modules/products`, `@modules/products/tests/factories`**: `productService` updates the catalogue release date, and `createProduct` builds the product in the two-dates test.
- **`@modules/shop`**: `shopDayOf` converts the date used in the catalogue update.

## Notes
- The `claim` spy targets a repository internal. A comment in the file explains that a competing write cannot be staged through a public entry point inside the single transaction.
- In the race test the event is called by hand. A real receipt would announce it and the listener would race the test.
- The "paid listener never ran" test never calls `fulfillmentOrdersOf` before receiving stock, so the fulfillment orders do not yet exist.
- The two-dates test asserts with `arrayContaining`, so it does not fix the order of the returned fulfillment orders.
