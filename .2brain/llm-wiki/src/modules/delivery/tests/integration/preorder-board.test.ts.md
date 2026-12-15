---
source: src/modules/delivery/tests/integration/preorder-board.test.ts
source_sha256: 3838be810324e7a19a040731c2c5eb225566f1109aacc5aafce3708a793e1c46
context_sha256: 66536b1a0841d68600a0ab7b5a76833fd938ae99ef1863f9a5c2838ade3a9942
generated_at: 2026-12-14T12:35:58.796457+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/preorder-board.test.ts

## Purpose
Integration tests for the delivery module's preorder board reads, run against fulfillment orders in every state. They check that each state filter returns exactly the rows whose own `state` matches. The file's header says the Mongo condition and `boardStateOf` are written twice, and these tests keep the two as one rule. They also cover the Late view, the due-soon warning, the product summary totals, and which caller can see which rows. The header links to `docs/modules/delivery.md#the-preorder-board`.

## Key elements
- **Setup**
  - `setupTestDb()` sets up the test database.
  - `@infrastructure/adapters/mailer` is mocked, with `enqueueEmail` as a `jest.fn()`.
  - `beforeEach` calls `resetDomainEvents()`, then `deliveryModule.subscribe()`, then `markDomainEventsWired()`. `afterEach` calls `resetDomainEvents()`.
- **Helpers**
  - `inDays(days)` returns a date that many days from now.
  - `placed(quantity, days, buyer?)` creates a paid preorder order and its fulfillment orders.
  - `arrive(productId, quantity)` receives stock through `inventoryService.receive`, then calls `settleOutboxNudges()` so the allocation reaches delivery.
  - `board(query, now?)` returns the rows of `deliveryService.listPreorderFulfillmentOrders` as an admin.
  - `orderIdsOf(rows)` returns the order ids sorted, for comparing sets.
  - `everyState()` creates six paid preorders, which the tests then take to different states.
- **Test groups**
  - **State filters:**
    - Compares each of `waiting`, `allocated`, `shipped` and `canceled` against the `state` the rows report. One order is also held through `holdFulfillmentOrder`.
    - Checks the `delivered` flag on shipped rows.
  - **Late and due-soon:**
    - The `late: true` filter, evaluated against an injected `now`.
    - The `dueWithin: 7` warning.
    - `slippedDays` after a product's `releaseDate` is moved.
  - **Product summary:** `summarizePreorders` counts `paid`, `allocated`, `waiting`, `shipped`, `canceled` and `late`. The states must sum to `paid`, and `late` is a subset of `waiting`.
  - **Access:**
    - A buyer sees only their own rows, in both the list and the summary.
    - An admin sees all rows.
    - A buyer does not see an order staff deleted, but an admin does.
    - A caller with no session sees nothing.
  - **Cause filter:** `preorder`, `backorder` and `any`.
  - **HTTP:** a last group covers the board and summary over HTTP, filtered by a product id typed in capitals. It is cut off in the visible content, so it isn't described further.

## Relationships
- `src/modules/delivery/services/index.ts`: `deliveryService` is the system under test. It provides `listPreorderFulfillmentOrders`, `summarizePreorders`, `cancelAllForOrder` and `holdFulfillmentOrder`.
- `src/modules/delivery/module.ts`: the default export, `deliveryModule`, is subscribed before each test to wire the delivery event handlers.
- `src/kernel/events.ts`: `resetDomainEvents` and `markDomainEventsWired` control event wiring per test.
- `src/kernel/outbox.ts`: `settleOutboxNudges` flushes pending outbox work, so stock arrivals and product updates take effect before assertions.
- `src/modules/delivery/tests/factories.ts`: supplies `paidPreorderOrder`, `paidBackorderOrder`, `fulfillmentOrdersOf`, `shipEverything` and `deliverEverything`.
- `src/modules/orders/tests/factories.ts`: `forceOrderStatus` sets order statuses directly.
- `src/modules/orders/index.ts`: exports `orderService`, whose `removeById` deletes an order as an admin.
- `src/modules/inventory/index.ts`: exports `inventoryService`, whose `receive` is used to receive stock.
- `src/modules/products/index.ts`: exports `productService`, whose `updateById` changes `releaseDate`.
- `src/modules/shop/index.ts`: `shopDayOf` normalizes the new release date.
- `src/types/index.ts`: `OrderStatus`.
- The caller and HTTP helpers come from `@tests/callers` and `@tests/http`.
- The orders services, inventory services, products services and `src/modules/shop/service.ts` are graph neighbors. Their symbols aren't used directly in the visible content.

## Notes
- Several tests rely on `forceOrderStatus(..., OrderStatus.processing)` before shipping, so shipments can be made.
- Late-view tests pass a future `now` to the service rather than waiting. The assertion that `board({ late: true })` is empty without it shows nothing is late at the real current time.
- The `late` rows include an allocated, unshipped order. The test comment says the sweep would leave this order alone.
- Only a finished order can be hidden by an admin delete, so the test first forces the order to `canceled`.
