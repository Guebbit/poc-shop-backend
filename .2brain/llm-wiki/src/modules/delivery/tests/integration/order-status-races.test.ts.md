---
source: src/modules/delivery/tests/integration/order-status-races.test.ts
source_sha256: de781da539ffb91f8dd7c38e7ae915f5706bef775fa32ff83a43b8358e27332a
context_sha256: 4514cb39cbc795550603ab92e014df6eb9e0f9163e77f58165e3ed53f90fa9ca
generated_at: 2026-12-14T12:35:37.972406+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/order-status-races.test.ts

## Purpose
Integration test that exercises the delivery module's ship door and the orders cancel endpoint under real HTTP contention. It checks that concurrent status-changing requests on the same order cannot both pass a check and both write, and that the shipped-parcel email follows only a commit that actually landed.

## Key elements
- **`mockEnqueueEmail`**: the mocked `enqueueEmail` from the mailer adapter (via `jest.mock`). It stands in for the mail queue so the tests can count which mail was enqueued.
- **`SHIPMENT_WON` / `CANCEL_WON`**: the two allowed end states of a ship-vs-cancel race. Each fixes the ship status, cancel status, order status, shipment count and fulfillment-order status.
- **"two admins racing the same ship door"**:
  - *Ships once*: fires `RACE_SIZE` concurrent shipment POSTs for one fulfillment order. It expects exactly one 201, with the rest 409 and no 5xx. It also expects exactly one email, one shipment, and the order ending `shipped`.
  - *Partial shipments*: the order has quantity 3 and each racer asks for 1 unit. It expects exactly three 201s, three shipped units in total, and the order ending `shipped`.
- **"a ship racing a cancel of the whole order"**: runs one shipment POST and one `/orders/:id/cancel` POST together with `Promise.all`. It then asserts the observed state equals `SHIPMENT_WON` if the ship returned 201, and `CANCEL_WON` otherwise. A hybrid state matches neither.
- **"a first shipment from a paid order that moved away meanwhile"**: spies on `orderService.markProcessing` to resolve `null` once. It expects 409 with error code `ORDER_NOT_PAID`, no shipments, and the order still `paid`.

## Relationships
- **`tests/support/*`**:
  - `setupTestDb` sets up the database.
  - `api` and `authenticateAs` make authenticated admin HTTP calls.
  - `raceN`, `RACE_SIZE`, `countStatus` and `expectNoServerErrors` run and assess the concurrent requests.
  - `eventually` polls until the email has been enqueued.
- **`@modules/products/tests/factories`**: `createProduct` provides the product.
- **`@modules/orders/tests/factories`**: `createOrder`, `readOrder` and `toOrderItem` seed and read orders.
- **`../factories` (delivery)**: `fulfillmentOrdersOf` and `shipmentsOf` read back the fulfillment orders and shipments.
- **`@modules/orders` (`orderService`)**: `markProcessing` is spied on in the last test.
- **`@infrastructure/adapters/mailer`**: `enqueueEmail` is mocked.
- **`@kernel/outbox`**: `settleOutboxNudges` is awaited so the outbox relay finishes. The shipped email and delivery's cancel listener both depend on it.
- **`@types`**: `OrderStatus` supplies the status values.

## Notes
- The shipped email rides the `shipment.shipped` event through the outbox. The test therefore waits with `eventually` plus `settleOutboxNudges()`, then settles once more to catch stragglers, before asserting exactly one call.
- In the ship-vs-cancel test, fulfillment orders are cancelled by delivery's listener after the cancel event. The test settles the outbox before reading the final state.
- The `paid` test cannot force a real race, so it simulates losing the conditional `paid → processing` write by mocking `markProcessing`. `afterEach` calls `jest.restoreAllMocks()` to undo the spy.
- The `paid` test asserts that a fulfillment order already exists for the paid order, with a comment noting that `paid` has none until one is made.
- Each request sets a fresh `Idempotency-Key` (`randomUUID()`), so no two racers share a key.
