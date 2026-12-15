---
source: src/modules/orders/tests/integration/fulfillment-filter.test.ts
source_sha256: 809394a6462b0d9fa3e99c9e93ce75f9eb1ad909ed688fc4e993c4575f943834
context_sha256: 2fe225c724fe2273841f24b83751774c2d57f7ba994b5bbe0e0d919f96122922
generated_at: 2026-12-14T13:30:03.098019+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/fulfillment-filter.test.ts

## Purpose
Integration test for listing orders by `fulfillmentStatus` (the `GET /orders?fulfillmentStatus=` filter) against a real Mongo database. It checks that each filter value selects exactly the orders whose serialized `fulfillmentStatus` reads that value. The pure logic is covered separately in `src/modules/orders/tests/unit/fulfillment.test.ts`. This file checks that the filter conditions behave the same way in the database.

## Key elements
- `setupTestDb()` — sets up the test database for the suite.
- `buyerOrder(status)` — creates a user with a unique email (`buyer-N@example.com`) and an order with one product item at the given status.
- `orderWith(status, fulfillment?)` — builds on `buyerOrder`. If a partial `FulfillmentSummary` is given, it writes a `fulfillment` subdocument directly through `orderModel.updateOne`. Unspecified fields default to `shipped: false` and zero counts for `remaining`, `onHold`, `awaitingStock` and `undelivered`. It returns the order id as a string.
- `listed(fulfillmentStatus)` — calls `orderService.search({ fulfillmentStatus }, UNSCOPED)` and returns the ids of the items.
- Tests:
  - Each value (`unfulfilled`, `on_hold`, `in_progress`, `partially_fulfilled`, `shipped`, `fulfilled`) selects only its own orders. `unfulfilled` covers both the pending order and the paid order.
  - `awaiting_shipment` selects paid or processing orders, including partly shipped and on-hold ones. It excludes pending orders, shipped orders and a canceled order that has `paidAt` set.
  - Each listed order's serialized `fulfillmentStatus` equals the value it was filtered by (`on_hold`, `partially_fulfilled`).
  - A caller-supplied scope (`{ _id }`) is narrowed by the filter, not replaced by it.

## Relationships
- `src/modules/orders/services/index.ts` provides `orderService`, whose `search` method is the unit under test.
- `src/modules/orders/model.ts` provides `orderModel`, used to write fulfillment data and `paidAt` directly.
- `src/modules/orders/domain/index.ts` (with `src/modules/orders/domain/fulfillment.ts`) supplies the `FulfillmentSummary` type.
- `src/types/index.ts` supplies `OrderStatus` and `OrderFulfillmentFilter`.
- `src/modules/orders/tests/factories.ts` supplies `createOrder` and `toOrderItem`. `src/modules/users/tests/factories.ts` supplies `createUser`. `src/modules/products/tests/factories.ts` supplies `createProduct`.
- `tests/support/setup-test-db.ts` supplies the DB lifecycle.
- `src/infrastructure/persistence/create-repository.ts` supplies the `UNSCOPED` constant, which means no extra scope restriction on the search.

## Notes
- Each order needs its own buyer, so `buyerOrder` increments a module-level counter to give each user a distinct email.
- Result order is not guaranteed, so multi-id assertions sort both sides with `toSorted()`.
- The tests seed `fulfillment` and `paidAt` directly on the model rather than going through the delivery flow. This isolates the filter from whatever would normally compute the summary.
