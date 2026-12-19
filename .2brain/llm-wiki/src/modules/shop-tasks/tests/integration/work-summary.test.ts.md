---
source: src/modules/shop-tasks/tests/integration/work-summary.test.ts
source_sha256: 858be2fd148e861a06f750377c5ee81c7fdbbcbdf1fd11e6911a2af740119797
context_sha256: 6c8c4d1415198cfed726f62180e446583e4cba06a8f6f54f062e0a252505922f
generated_at: 2026-12-19T12:11:38.502177+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/integration/work-summary.test.ts

## Purpose
Integration tests for `GET /shop-tasks/summary` against the real app and a real test database. They check that each count equals the total of the list its screen shows, that a caller only gets the keys for screens they may open, that an order leaving the work leaves the count, and that zero is returned as `0` rather than omitted.

## Key elements
- `setupTestDb()` and `afterEach(resetDomainEvents)`: set up the DB for the suite and clear domain events between tests.
- `summaryFor(bearer)`: calls the summary endpoint with an Authorization header.
- `badgeOf(bearer)`: returns only `salesPayments` from the summary.
- `listTotal(bearer, url)`: returns `meta.totalItems` from a list endpoint, so the summary can be compared with the list it should match.
- `orderIn(status, extras)`: creates an order in the given status for a new buyer. A module-level `buyers` counter keeps emails and usernames unique.
- Test cases:
  - **Admin count parity:** summary values equal list totals for `/orders?fulfillmentStatus=awaiting_shipment`, `/returns?status=requested`, `/delivery/fulfillment-orders?late=true` and `/inventory/levels?lowOnly=true`. It also asserts `salesOrders` is 2 and `inventory` is greater than 0. Pending and soft-deleted orders are excluded.
  - **Payment attention and late preorder:** a cash payment with a refund still owed counts as one `salesPayments`. A paid preorder whose `expectedAt` has passed counts as one `salesPreorders`.
  - **Over-refund and reconcile:** a payment refunded past what was paid counts as 1. After `POST /payments/:id/reconcile` the badge is 0, and `paymentService.attentionCounts()` items sum to 0.
  - **Zero values:** an empty system returns all five keys as `0`.
  - **Shipping:** forcing a paid order to `shipped` drops `salesOrders` from 2 to 1.
  - **Role scoping:** a `warehouse` caller gets only `inventory`, `returns`, `salesOrders` and `salesPreorders`.

## Relationships
- `tests/support/http.ts`: provides `api`, `authenticateAs` and `authenticateAsRole`.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/callers.ts`: provides `asAdmin` and `callerContextAs`, used to build caller contexts for payment calls.
- `src/kernel/events.ts`: `resetDomainEvents` clears events after each test.
- Test factories from other modules are used to seed data:
  - users: `createUser`
  - products: `createProduct`
  - orders: `createOrder`, `forceOrderStatus`, `toOrderItem`
  - inventory: `forceStockLevel`
  - returns: `insertBareReturns`
  - delivery: `paidPreorderOrder`, `fulfillmentOrdersOf`, `setFulfillmentOrderState`
  - payments: `refundOrderPayment`, `refundPastPaid`
- `src/modules/payments` (`index.ts`): exports `paymentService`, which the tests call directly to record offline cash payments and to read attention counts.
- `src/types/index.ts`: supplies `OrderStatus`.

## Notes
- The first test compares the summary with live list queries. It also asserts concrete values (2 orders, inventory > 0) so the comparison cannot pass with both sides empty.
- The test titled "sends zero as zero" runs against an empty database, so it only covers the administrator case.
- Payment-related state is set up through `paymentService` and factory helpers, not only through HTTP.
