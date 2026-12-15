---
source: src/modules/delivery/tests/integration/backorder.test.ts
source_sha256: a9c7bdd44e2119e4e6b460b3c060e68554dce0a692ecd8c9605f821889215bd1
context_sha256: 3fd6aa9526d1625191e847abe15782c51857346157a6e1dce9b4e7214cf0acb8
generated_at: 2026-12-14T12:35:10.385650+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/backorder.test.ts

## Purpose
Integration tests for how the delivery module handles a paid backorder. They cover splitting an order into a shelf part that ships now and an owed part held for stock, and the daily preorder sweep. They also cover releasing held parts when stock arrives, and notifying buyers when a product's restock date moves. They use real inventory and a real outbox, and mock only the mailer's queue.

## Key elements
- `jest.mock('@infrastructure/adapters/mailer')`: replaces `enqueueEmail` with `mockEnqueueEmail`, so tests can assert which mail was enqueued.
- `beforeEach` / `afterEach`: reset the domain events, subscribe `deliveryModule`, call `markDomainEventsWired()`, then clear mocks after each test.
- `inDays(days)`: returns a date that many days from now (`DAY` = 86,400,000 ms).
- `moveRestockDate(productId, to)`: calls `productService.updateById` with a new `restockDate` (or `null`), then `settleOutboxNudges()`.
- `waitingOf(orderId)`: returns the fulfillment order with `holdReason === 'awaiting_stock'`.
- `delayedEvents()`: reads `fulfillment_order.delayed` payloads from `outboxEventModel`, oldest first.
- Test groups:
  - **Grouping a paid backorder:**
    - A partial shelf gives order 1 `open` and order 2 `on_hold`. The held order has `holdReason: 'awaiting_stock'`, `cause: 'backorder'` and `agreedAt` set to the restock date the buyer saw.
    - A promise made with no restock date is marked `defaulted` and is about 30 days out.
    - Nothing is held when the shelf covers the whole line.
  - **Daily sweep:** `deliveryService.runPreorderSweep` notifies a default-promised buyer around day 30 (`notified: 1` at 29.5 days, `0` at 28.5). The order stays `on_hold`, and a `delayed` event with reason `due` is written.
  - **Stock arriving:** `inventoryService.receive` releases the owed part, so both orders become `open`.
  - **Restock date moves:**
    - A later date writes a `delayed` event with reason `moved` and keeps the buyer waiting.
    - Clearing the date also writes a `moved` event and leaves `expectedAt` undefined.
    - A buyer promised the 30-day default is left alone: no events, no email, and `expectedAt` is unchanged.
    - Changing a product's `releaseDate` does not notify a backorder buyer.

## Relationships
- `@modules/delivery/tests/factories`: supplies `paidBackorderOrder` and `fulfillmentOrdersOf` to set up and read orders.
- `@modules/delivery/services` (`deliveryService`) and `@modules/delivery/module` (`deliveryModule`): the code under test; the module is subscribed to domain events in `beforeEach`.
- `@modules/products` (`productService`), `@modules/inventory` (`inventoryService`) and `@modules/shop` (`shopDayOf`): used to change restock dates, receive stock and convert dates to shop days.
- `@kernel/outbox` (`outboxEventModel`, `settleOutboxNudges`) and `@kernel/events` (`resetDomainEvents`, `markDomainEventsWired`): used to wire events and flush and inspect the outbox.
- `@infrastructure/adapters/mailer`: mocked, as described above.
- `@tests/setup-test-db` (`setupTestDb`) and `@tests/callers` (`testCallerContext`): provide the test database and a caller context.

## Notes
- The tests rely on the module header's rule that an order promised the 30-day default is never told about catalogue date changes.
- Always call `settleOutboxNudges()` before asserting on outbox events or on reactions to them.
- The file's `@see` points to `docs/modules/delivery.md#preorders-and-a-moved-date`.
