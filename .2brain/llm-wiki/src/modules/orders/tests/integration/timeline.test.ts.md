---
source: src/modules/orders/tests/integration/timeline.test.ts
generated_at: 2026-12-19T11:49:32.112754+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/timeline.test.ts

## Purpose
Integration tests, run against a real Mongo database through the order service's public API, for the order timeline. They check that each state change writes one timeline row in the same transaction as the change, that each reader sees only the rows and fields their audience allows, and that erasure, retention and export rules are applied. The module doc points to `docs/modules/orders.md#the-timeline`.

## Key elements
- **Setup**: `setupTestDb()` runs for the whole file, and `beforeEach(seedStartingRates)` seeds tax rates. `afterEach` calls `jest.restoreAllMocks()` and `resetDomainEvents()`.
- **Helpers**:
  - `orderOfBuyer(n, status, {digital?})` creates an order for a distinct buyer, with a unique email, username and SKU. A digital order uses a product with `requiresShipping: false`.
  - `daysAgo(days)` returns a past `Date`.
  - `typesOf(rows)` maps timeline rows to their `type` strings.
- **`describe('what each move writes')`**:
  - `created` is written when an order is placed.
  - Paying, processing, shipping and delivering each write one row. The row carries the `actor`, and `data` such as the payment `method` or `withdrawUntil`.
  - `markFulfillmentComplete` writes `shipped` then `delivered` for a physical order, and `delivered` alone for a digital one.
  - A move that loses its race (marking a canceled order paid) writes no row.
  - If `outboxEventModel.create` is mocked to fail, the move's row rolls back too.
  - Cancellation records `by: 'customer'` with the buyer's id as actor. The system erasure sweep records `by: 'system'` with no actor.
  - `overrideStatus` writes a `status_overridden` row with the reason as staff `text` and `data: {mode, from, to}`.
- **`describe('who reads what')`**:
  - `timelineAs` shows staff every row with its actor. The buyer gets only buyer-audience rows, with no `actor`.
  - Each row has an `audience` field (`buyer` or `staff`).
  - Staff text never appears in the buyer's view.
- **`describe('what the law lets go')`**:
  - Erasing a staff account (`eraseAsScheduled`) removes the actor from its rows but keeps the rows.
  - `scrubTimelineText()` unsets staff text older than `NODE_ORDER_EVENT_TEXT_RETENTION_DAYS` and returns the count scrubbed. A second run returns 0, and the rows are kept.
  - `removeById(id, true)` deletes the order's timeline rows.
- **`describe('the buyer`s data export')`**:
  - `collectTimelineOf(userId)` returns rows for the account's own orders only, including staff text. The test comment says it excludes the staff member's identity.
  - The visible part of this block ends mid-assertion, and any further tests in the file are not shown.

## Relationships
- Calls the order service through `src/modules/orders/services/index.ts` (`orderService.markProcessing`, `cancelOnRequestById`, `overrideStatus`, `appendTimeline`, `scrubTimelineText`, `collectTimelineOf`, `removeById`). It also calls `orderService.create` to place an order.
- Calls `src/modules/orders/services/status.ts` (`markShipped`, `markDelivered`, `markFulfillmentComplete`), `src/modules/orders/services/cancel.ts` (`cancelForErasureById`) and `src/modules/orders/friends/payments.ts` (`markPaid`) directly.
- Reads `orderEventModel` from `src/modules/orders/model.ts` to count rows. It uses `withdrawUntilFrom` from `src/modules/orders/domain/index.ts` to compute the expected `withdrawUntil`.
- Uses `withTransaction` from `src/infrastructure/runtime/database.ts` to run moves and `appendTimeline` calls in one transaction.
- Uses `outboxEventModel` and `settleOutboxNudges` from `src/kernel/outbox.ts`, and `resetDomainEvents` from `src/kernel/events.ts`.
- Uses the factories in `src/modules/orders/tests/factories.ts` (`createOrder`, `seedOrder`, `toOrderItem`, `timelineAs`, `timelineOf`), `src/modules/products/tests/factories.ts`, `src/modules/users/tests/factories.ts` (`createUser`, `eraseAsScheduled`) and `src/modules/tax-rules/tests/factories.ts` (`seedStartingRates`).
- Imports `OrderStatus` from `src/types/index.ts`. Shared test utilities come from `@tests/*` (`setup-test-db`, `environment`, `checkout-modules`, `callers`).

## Notes
- The default fixture email is taken once per test, so extra buyers must come from `orderOfBuyer`.
- The erasure test calls `registerCheckoutModules()` first.
- The retention test sets its window with `setEnvironment`.
