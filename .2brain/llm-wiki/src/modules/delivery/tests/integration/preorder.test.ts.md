---
source: src/modules/delivery/tests/integration/preorder.test.ts
generated_at: 2026-12-14T12:36:18.605326+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/preorder.test.ts

## Purpose
Integration test for a paid preorder moving through the delivery module. It checks that grouping uses the release date the order froze, not the current catalogue. It also checks that the resulting fulfillment order waits `on_hold` for stock, and that a stock receipt releases it through the outbox, either whole or split when the delivery is short. It uses real inventory and a real outbox, so the tests exercise the seam between the two modules.

## Key elements
- **Setup**: `setupTestDb()` runs once. Before each test, `beforeEach` calls `resetDomainEvents()`, `deliveryModule.subscribe()` and `markDomainEventsWired()`. `afterEach` resets the domain events again.
- **`inDays(days)`**: returns a release `Date` that many days from now. It uses a `DAY` constant.
- **`receiveAndSettle(productId, quantity)`**: calls `inventoryService.receive(...)`, then `settleOutboxNudges()` so the outbox delivers the events the receipt announces.
- **`describe('grouping a paid preorder')`**:
  - A preorder line becomes one `on_hold` fulfillment order with `holdReason: 'awaiting_stock'`. Its `agreedAt` and `expectedAt` equal the release date, and the stored order's `fulfillment` shows `onHold: 2` and `awaitingStock: 2`.
  - A later catalogue change to the product's `releaseDate` does not change the result, because the order froze its own date.
- **`describe('stock arriving for a paid preorder')`**:
  - A delivery that covers the order releases the whole fulfillment order to `open`. The `holdReason` is cleared, and the stored fulfillment shows `onHold: 0`, `awaitingStock: 0` and `remaining: 2`.
  - A short delivery splits the order. For 3 units ordered and 2 received, fulfillment order 1 stays `on_hold` with quantity 1 and number 2 is `open` with quantity 2. The new order inherits `agreedAt`.
  - If the paid listener never ran, receiving stock still creates the fulfillment orders and opens them.
  - Announcing the same allocation twice is harmless.
  - A split that loses its race is simulated by making the repository's `claim` return `null` once. The first release rejects with `DELIVERY_NOT_RELEASABLE` and leaves one fulfillment order. A retry then splits it, and two of the three units move.
  - One order holding the same product at two release dates is served earliest-promise first. The test builds this with `createOrder` and `toOrderItem`, sets a backorder limit, reserves and commits through `inventoryService`, then receives 1 unit.

## Relationships
- **Delivery**: `module.ts` provides `deliveryModule`, which the test subscribes to the domain events. The test also drives the delivery service (`services/index.ts` in the delivery module) and the delivery repository (`repository.ts`), spying on the repository's `claim`. The delivery test factories (`tests/factories.ts`) supply `paidPreorderOrder` and `fulfillmentOrdersOf`.
- **Kernel**: `@kernel/events` supplies `resetDomainEvents` and `markDomainEventsWired`. `@kernel/outbox` supplies `settleOutboxNudges`, which flushes the outbox after a receipt.
- **Inventory**: `inventoryService` (from the inventory index) provides `receive`, `setBackorderLimit`, `reserveForOrder` and `commitForOrder`.
- **Orders**: the orders module's service reads the stored `fulfillment` summary of the order. Its test factories `createOrder` and `toOrderItem` build the two-date order.
- **Products**: the products module's service changes the catalogue release date. Its test factories supply `createProduct`.
- **Shop**: `shopDayOf` converts a date to the value passed as the new `releaseDate`.
- **Other helpers**: `createUser` comes from the users factories and `testCallerContext` from `@tests/callers`.

## Notes
- The `claim` spy targets a repository internal. A comment explains that a competing write cannot be staged through a public door inside the one transaction. The test calls the release by hand because a real receipt would announce the event and let the listener race.
- The "paid listener never ran" test skips the `fulfillmentOrdersOf` call that the other tests make before receiving stock. That call triggers fulfillment-order creation, so the test depends on the receipt path creating them itself.
- The two-date test asserts with `arrayContaining`, so it checks the early date is `open` and the late date `on_hold` but not the number or order of fulfillment orders.
- The file's `@see` points to `docs/modules/delivery.md#a-short-stock-delivery`.
