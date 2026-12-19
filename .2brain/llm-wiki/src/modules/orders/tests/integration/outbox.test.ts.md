---
source: src/modules/orders/tests/integration/outbox.test.ts
source_sha256: 58f912e4a35eaff78d2c89fc17d4d5a0b381edf19f33f5dd1c7e99e319a64e1a
context_sha256: b2702679c220488ba778bc538e8490ba6d1b5a1d67a4a0e7097879fe93e8dead
generated_at: 2026-12-19T11:48:13.998580+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/outbox.test.ts

## Purpose
Integration test (real Mongo) for the orders module's transactional outbox. Each code path that moves an order is tested twice. A successful write must produce the matching outbox event row. A failed outbox write must roll back the order write too. The file's doc comment points to `docs/understand/outbox.md#what-it-guarantees`.

## Key elements
- `failNextOutboxWrite()`: spies on `outboxEventModel.create` and rejects the next call with `Error('disk full')`, which simulates a database dying mid-transaction.
- `rowsNamed(name)`: returns the outbox rows for one event name, oldest first.
- `place()`: creates a user and a product (`onHand: 10`), then places a real order through `orderService.create` with an admin caller context.
- `pendingOrderOfBuyer()`: creates a user, a product and a pending order, and returns `{ user, order }` so the buyer can cancel it.
- Test groups:
  - **Status move reported to orders**:
    - `markPaid` writes one `order.status_changed` row. The row is keyed by `aggregateId` = order id, with payload `{orderId, from: 'pending', to: 'paid'}`.
    - A move that lost its race (`markPaid` on a canceled order) returns a null result and writes no event.
    - An `it.each` over `markPaid`, `markProcessing`, `markShipped`, `markDelivered` and `markFulfillmentComplete` checks that a failed event write leaves the order in its original status and the outbox empty.
  - **Admin override**: `overrideStatus` writes `order.status_changed`. If the event write fails, the order status is unchanged and its timeline is empty.
  - **Placing an order**: writes `order.created` with payload `{orderId}`. If the event write fails, no order is created (`countOrders()` is 0).
  - **Cancelling an order**: `cancelOnRequestById` by the customer writes `order.canceled` with payload `{orderId, refund: true, cause: 'customer', informedAt}`. If the event write fails, the order stays `pending`.

## Relationships
- `src/kernel/outbox.ts`: supplies `outboxEventModel`, which the tests query, count and spy on. It also supplies `settleOutboxNudges`, which the tests await after successful writes before asserting.
- `src/modules/orders/events.ts`: supplies the event-name constants `ORDER_CREATED`, `ORDER_CANCELED` and `ORDER_STATUS_CHANGED`.
- Order code under test:
  - `src/modules/orders/services/index.ts` (`orderService`: `create`, `markProcessing`, `cancelOnRequestById`).
  - `src/modules/orders/services/status.ts` (`markShipped`, `markDelivered`, `markFulfillmentComplete`).
  - `src/modules/orders/services/override.ts` (`overrideStatus`).
  - `src/modules/orders/friends/payments.ts` (`markPaid`).
- `src/infrastructure/runtime/database.ts`: supplies `withTransaction`, which is used to wrap `markFulfillmentComplete` with a session.
- `tests/support/setup-test-db.ts`: `setupTestDb()` provides the Mongo test database.
- `tests/support/callers.ts`: supplies `callerContextAs` and `asCustomer` for caller contexts.
- Factories (`src/modules/orders/tests/factories.ts`, `src/modules/users/tests/factories.ts`, `src/modules/products/tests/factories.ts`, `src/modules/tax-rules/tests/factories.ts`): seed users, products, orders and starting tax rates (`seedStartingRates` runs in `beforeEach`). The order factories also provide `readOrder`, `countOrders` and `timelineOf` for assertions.
- `src/types/index.ts`: supplies the `OrderStatus` enum.

## Notes
- `afterEach` calls `jest.restoreAllMocks()`, so the `create` spy never leaks between tests.
- The failure case for `markFulfillmentComplete` seeds a digital order (`seedDigitalOrder`). The other cases use `seedOrder`.
- Success-path tests call `settleOutboxNudges()` before asserting. Failure-path tests don't.
