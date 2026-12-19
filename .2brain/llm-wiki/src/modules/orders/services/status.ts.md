---
source: src/modules/orders/services/status.ts
source_sha256: e54e9570f19869dfba17e790b2013635a152cf737da31202404d87a8bf1a736c
context_sha256: f2c8244e384cd1735357903b73c3204b7b4110bdae06a6f924cd21cc358bface
generated_at: 2026-12-19T11:46:46.900667+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/status.ts

## Purpose
Holds the system-driven order status moves that other modules report to `orders`. `payments` reports settled money. `delivery` reports fulfillment starting, shipping and loss. `orders` is the only status writer. A reporting module asks for the move. This file checks that the move still applies (the writes are conditional) and announces it through the outbox once it lands.

## Key elements
- **`markPaid(orderId, paymentMethod?, by?, session?)`**
  - Moves an order to `paid` and stamps `paidAt`.
  - It uses its own conditional write (`orderRepository.markPaid`) rather than `markSystemMove`.
  - It returns `null` if the order is missing or no longer payable.
  - If the stock hold was already released, it first calls `inventoryService.retakeReleasedForOrder`. A `'short'` result returns `null`, which sends the payment down the refund path.
  - On success it commits stock in the same transaction (`inventoryService.commitForOrder`). If a racing move won the order, it releases the retaken units instead.
  - The timeline row is `paid`, with the payment method as data when one is known.
- **`markProcessing`**: reports that fulfillment started (`process` event). It leaves a `processing` timeline row.
- **`markShipped`**: reports that the last unit left (`ship` event). It leaves a `shipped` timeline row. A partial shipment never reaches it, so the order stays `processing`.
- **`markReopened`**: moves a `shipped` order back to `processing` after a lost shipment (`reopen` event). It leaves no timeline row of its own, because the loss has one.
- **`markReshipped`**: moves a `delivered` order back to `processing` for a replacement under the legal guarantee (`reship` event). It leaves no timeline row of its own either. Its body is not shown in the visible part of the file.
- **`markSystemMove`** (internal): the shared path for the `process`, `ship`, `reopen` and `reship` events. It reads `from` and `to` from `ORDER_EVENTS[event]`, writes with `orderRepository.updateStatusIfIn`, adds a timeline row via `withTimeline`, and announces `statusChangedEvent(orderId, from[0], to)`.
- **`announceMove`** (internal): uses `announceWithin` when the caller passes a session, and `announceInTransaction` otherwise.
- **`MOVE_ROW`**: maps each system event to its timeline row type (`reopen` and `reship` map to `undefined`).
- **`settleRetaken`**: the tail of a late payment (see `markPaid`).

The imports also include `CANCEL_CAUSES` and `afterCancel` from `./cancel`, `withdrawalPeriodDays` from `../config`, and several domain helpers. The visible portion of the file does not use them.

## Relationships
- **`@kernel/outbox` (`src/kernel/outbox.ts`)**: supplies `announceWithin`, `announceInTransaction` and the `OutboxAnnouncements` type. Every status move is announced through them.
- **`@modules/inventory` (`src/modules/inventory/index.ts`, `src/modules/inventory/services/index.ts`)**: `inventoryService` provides `retakeReleasedForOrder`, `commitForOrder` and `releaseForOrder`. `markPaid` uses them to keep stock consistent with payment.
- **`../domain` (`src/modules/orders/domain/index.ts`, `lifecycle.ts`, `fulfillment.ts`, `projections.ts`)**: supplies the lifecycle table `ORDER_EVENTS`, which is the only place each event's `from`/`to` sets are declared. It also supplies `isPayable` and related types and helpers.
- **`../config` (`src/modules/orders/config.ts`)**: provides `withdrawalPeriodDays`. The visible portion does not use it.
- **`./announce`, `./timeline`, `./cancel`**: `statusChangedEvent` builds the event, `withTimeline` writes history rows, and `./cancel` exports `CANCEL_CAUSES` and `afterCancel`.
- **`payments`**: its `settlePayment` calls `markPaid`. The doc comment describes `markPaid` as friend-only to `payments`.
- **`delivery`**: calls `markProcessing`, `markShipped`, `markReopened` and `markReshipped`. The last two go through `reopenForFulfillment`. The delivery integration test (`src/modules/delivery/tests/integration/service.test.ts`) exercises these paths.
- **`invoicing`**: issues the order's invoice in response to the `ORDER_STATUS_CHANGED` event from `markPaid`. The invoicing integration and contract tests depend on this chain.

## Notes
- Every write is conditional on the order's current status. Racing callers, such as a redelivered webhook or a retried scan, land and announce the move exactly once. A call that does not move the order returns `null`.
- If a `session` is passed, the move joins the caller's transaction and the caller wakes the outbox relay after commit. Without one, the move opens its own transaction.
- `markPaid` is marked `@internal` and is friend-only to `payments`. It moves an order to paid unchecked.
- The admin override reaches `processing` too, but it writes that move itself and does not go through this file.
