---
source: src/modules/delivery/tests/integration/service.test.ts
source_sha256: d6627db9c856fd6ed2c03448e6e0af7d8ce9c2219c665234d0b0bd28cd19041c
context_sha256: ca71d1e51ddc696f65911b4ada7f65e7be0d70070503b8abe430a548992bbd48
generated_at: 2026-12-19T11:29:55.948049+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/service.test.ts

## Purpose
Integration test suite for the delivery module. It runs against a real Mongo database (`setupTestDb`) and pins the shipping-rate rules and the fulfillment acts. The acts covered are creating fulfillment orders for paid orders, shipping them, and keeping the order and its delivery records in step. The shipped email is asserted through a mocked mail queue.

## Key elements
- **Mock of `@infrastructure/adapters/mailer`**: replaces `enqueueEmail` with a jest mock (`mockEnqueueEmail`). Cases check the template (`delivery.shipment-shipped`), the recipient and the data payload.
- **`wireDelivery()`**: resets domain events, calls `deliveryModule.subscribe()`, then `markDomainEventsWired()`. This lets the outbox deliver events to the module's own listeners, as the app boot does.
- **`admin`**: a `callerContextAs('admin')` context used for every act.
- **`processingOrderOf(quantities, extras, email)`**: creates a user, products priced `10.00` and a `processing` order. It returns `{ user, order, products }`.
- **`shipFrom(orderId, input, number)`**: finds the order's fulfillment order by `number` and calls `deliveryService.shipFulfillmentOrder` as admin.
- **`describe('rates')`**: tests `findShippingMethod` and `priceShipping`.
  - The flat rate applies below the free-above threshold and `0.00` applies at it.
  - A method with no threshold is never free.
  - `pickup` is free and still listed as a method.
  - An unknown id returns `undefined`.
  - `express` is the only tracked method.
- **`describe('the fulfillment orders of a paid order')`**:
  - They are created once, even under concurrent reads.
  - Nothing is created, and nothing throws, when a cancel lands between the read and the write. This is tested by mocking `orderService.recordFulfillmentProgress` to return `null`.
  - None are created for unpaid orders or orders past dispatch.
  - The `paid` listener creates them after `markPaid` and `settleOutboxNudges`.
  - The list endpoints return empty lists for unpaid orders and expose `actions.ship` once the fulfillment order exists.
- **`describe('shipping a whole fulfillment order')`**: checks that shipping:
  - writes the shipment (number, tracking code, lines);
  - moves the order to `shipped`, with `fulfillment` set to `{ shipped: true, remaining: 0, undelivered: 1 }`;
  - closes the fulfillment order;
  - enqueues the tracking email exactly once.
  
  Two resilience cases cover the email path. The first is a failed buyer lookup (`userService.getById` rejects), where the email falls back to `username ?? email`. The second is a failing mail queue, where the ship still succeeds.

## Relationships
- **Mailer** (`@infrastructure/adapters/mailer`): mocked. **Logger** (`@infrastructure/adapters/logger`): imported and used in the mail-failure case.
- **`@kernel/outbox`** (`settleOutboxNudges`) and **`@kernel/events`** (`resetDomainEvents`, `markDomainEventsWired`): drive and reset event delivery between cases.
- **`@modules/delivery/module`**: `subscribe()` registers the listeners under test.
- **`@modules/delivery/domain`** (`findShippingMethod`, `priceShipping`, `SHIPPING_METHODS`): exercised directly by the rates tests.
- **`@modules/delivery/services`** (`deliveryService`): the main subject. The suite also uses the delivery `repository` (`fulfillmentOrderRepository`) and imports `fulfillmentOrderModel` from the delivery `model`. The `tests/factories` helpers `fulfillmentOrdersOf` and `shipmentsOf` are used to read records.
- **Inventory and audit**: the suite imports `inventoryService` from `@modules/inventory` and `registerAuditSink` from `@infrastructure/observability/audit`. They are used in cases outside the visible portion.
- **Other modules**: the suite also uses the orders, users, products and tax-rules test factories and services (`orderService`, `markPaid`, `userService`).

## Notes
- `fulfillmentOrdersOf` creates the fulfillment orders on first call, so a read in these tests stands in for the `paid` listener. The tests rely on this.
- `afterEach` calls `jest.restoreAllMocks()` and `resetDomainEvents()`. `beforeEach` seeds the starting tax rates with `seedStartingRates`.
- The module doc says the suite also covers part-shipments, the withdrawal clock, holds, digital fulfillment, shipping from `paid` and order cancel. The first 12,000 characters of the file don't include those cases.
