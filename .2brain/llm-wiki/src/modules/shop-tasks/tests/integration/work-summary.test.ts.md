---
source: src/modules/shop-tasks/tests/integration/work-summary.test.ts
source_sha256: cb9fb486607bda0bf48778021d4fe480272bf82617298bc553690d641c171cbf
context_sha256: 6c8c4d1415198cfed726f62180e446583e4cba06a8f6f54f062e0a252505922f
generated_at: 2026-12-14T14:13:18.345332+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/integration/work-summary.test.ts

## Purpose
Integration tests for `GET /shop-tasks/summary` against the real app and test database. They check that each count equals the total of the list its screen shows, that callers only get keys for screens their role may open, that an order leaving the work also leaves the count, and that zero is returned as `0` rather than omitted.

## Key elements
- `summaryFor(bearer)`: calls the summary endpoint with an `Authorization` header.
- `listTotal(bearer, url)`: calls a list endpoint and returns `body.meta.totalItems`, so the summary can be compared with what the screen displays.
- `orderIn(status, extras)`: creates an order in the given status for a new, uniquely named buyer (module-level `buyers` counter), with one product item. `extras` is merged into the order, e.g. `deletedAt`.
- `afterEach(resetDomainEvents)`: clears domain events between tests.
- Test cases in `describe('GET /shop-tasks/summary')`:
  - **Admin parity**: seeds paid, processing, pending and soft-deleted paid orders, a requested return and a zero-stock product. Asserts that `salesOrders`, `returns`, `salesPreorders` and `inventory` equal the totals of `/orders?fulfillmentStatus=awaiting_shipment`, `/returns?status=requested`, `/delivery/fulfillment-orders?late=true` and `/inventory/levels?lowOnly=true`. `salesPayments` is expected to be `0`. It also asserts `salesOrders` is 2 and `inventory` is above 0, so the parity check isn't trivially empty.
  - **Payments and preorders**: one cash payment with a refund still owed gives `salesPayments` of 1. One paid preorder with a past `expectedAt` gives `salesPreorders` of 1.
  - **Zero case**: an admin on an empty database gets all five keys with value `0`.
  - **Shipping**: forcing one of two paid orders to `shipped` drops `salesOrders` from 2 to 1.
  - **Role scoping**: a `warehouse` caller gets exactly `inventory`, `returns`, `salesOrders` and `salesPreorders`, with no `salesPayments`.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` provides the database lifecycle.
- `tests/support/http.ts`: provides `api`, `authenticateAs` and `authenticateAsRole` for HTTP calls and bearer tokens.
- `tests/support/callers.ts`: `asAdmin` and `callerContextAs` build the actor and context passed to the payment calls.
- `src/kernel/events.ts`: `resetDomainEvents` is called after each test.
- `src/modules/payments/index.ts`: exports `paymentService`, whose `recordOfflinePayment` records the cash payment directly, without HTTP.
- `src/modules/payments/tests/factories.ts`: `refundOrderPayment` creates the owed refund.
- Other module factories seed data:
  - users: `createUser`
  - products: `createProduct`
  - orders: `createOrder`, `forceOrderStatus`, `toOrderItem`
  - inventory: `forceStockLevel`
  - returns: `insertBareReturns`
  - delivery: `paidPreorderOrder`, `fulfillmentOrdersOf`, `setFulfillmentOrderState`
- `src/types/index.ts`: supplies the `OrderStatus` enum.

## Notes
- The expected totals come from the list endpoints with `pageSize=1`, so only `meta.totalItems` is used.
- The payments test creates its own late preorder with `expectedAt` set one day in the past, after a release date set one day ahead.
- The soft-deleted paid order is in the admin parity test to check that deleted orders are not counted.
