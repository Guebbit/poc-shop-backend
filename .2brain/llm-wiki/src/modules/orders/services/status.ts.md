---
source: src/modules/orders/services/status.ts
source_sha256: e54e9570f19869dfba17e790b2013635a152cf737da31202404d87a8bf1a736c
context_sha256: 5a3cf78f544e88e8b7469dae61e55c48d0d002f18884bb56c6839f1366a3a846
generated_at: 2026-12-15T06:23:02.486966+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/status.ts

## Purpose
Handles status moves that other modules *report* to `orders` (`payments` settling money, `delivery` recording shipment and handover). `orders` is the only status writer. A reporting module asks for the move, and this file decides whether it still applies. Once it lands, the file announces it through the outbox.

## Key elements
- `markPaid(orderId, paymentMethod?, by?, session?)` reports that a payment settled.
  - It uses its own conditional write, `orderRepository.markPaid`, because `paid` stamps `paidAt` in the same write.
  - It first checks that the order exists and `isPayable`. If not, it returns `null`.
  - It then calls `inventoryService.retakeReleasedForOrder`. If that returns `short`, it returns `null`, which sends the payment down the refund path.
  - Otherwise it writes `paid` and commits the stock in the same transaction.
  - If a racing move wins the order, it releases the retaken units.
  - It records a `paid` timeline row with the method. The method is `by.method`, else `paymentMethod`, else `order.paymentMethod`.
- `markProcessing`, `markShipped`, `markReopened` and `markReshipped` each report one lifecycle move: `process`, `ship`, `reopen` or `reship`. Each takes an optional `session` and `actor` and returns the updated order or `null`.
  - `markReopened` moves a lost-shipment order from `shipped` back to `processing`.
  - `markReshipped` moves a `delivered` order back to `processing` for a replacement under the legal guarantee.
  - Their doc comments say `markReopened` and `markReshipped` are reached through `reopenForFulfillment`. That function is not visible in the part of the file shown here.
- `markSystemMove` (internal) is the shared path for those four moves.
  - It reads `from` and `to` from `ORDER_EVENTS[event]`.
  - It does a conditional `orderRepository.updateStatusIfIn`.
  - It wraps the write with `withTimeline`, then announces `statusChangedEvent(orderId, from[0], to)`.
- `MOVE_ROW` maps moves to timeline rows. `process` writes `processing` and `ship` writes `shipped`. `reopen` and `reship` write no row, because the loss or return that caused them has its own.
- `announceMove` (internal) runs the write and announcement with `announceWithin` when the caller passes a session. Otherwise it uses `announceInTransaction`.
- `settleRetaken` (internal) finishes a late payment. It writes `paid` and calls `commitForOrder`. If the order was lost, it releases the retaken units, unless the retake was `none`.

The imports also include `CANCEL_CAUSES`, `afterCancel`, `ORDER_CANCELED`, `UNDELIVERABLE_EVENT`, `settlementFor`, and the conformity, delivery-clock and withdrawal helpers. Their use is not visible in the shown portion.

## Relationships
- `src/modules/orders/friends/payments.ts` is the friend-only entry point for `markPaid`. The docs mark it `@internal` because it moves an order to paid unchecked.
- `src/modules/orders/repository.ts` supplies the conditional writes (`updateStatusIfIn`, `markPaid`, `findInSession`).
- `src/modules/orders/services/index.ts` is the neighbor that presumably re-exports this module.
- `inventoryService` (`@modules/inventory`) retakes, commits and releases stock inside the payment transaction.
- `./announce` provides `statusChangedEvent`, and `@kernel/outbox` provides the announcement helpers. Both emit `ORDER_STATUS_CHANGED`.
- `./timeline` provides `withTimeline`, which writes the timeline rows.
- `../domain` provides the `ORDER_EVENTS` table, which is the only place each event's `from` set is declared.
- `invoicing` issues the invoice from the `ORDER_STATUS_CHANGED` event. This is why the invoicing integration tests appear as neighbors.
- `delivery` calls the process, ship, reopen and reship moves inside its own transactions. The delivery service tests are neighbors for this reason.
- The orders integration tests cover this file: `service-status`, `outbox`, `ship-stock` and `timeline`. The contract tests are also neighbors.

## Notes
- Every move is a conditional write. Racing callers, such as a redelivered webhook or a retried delivery scan, land and announce exactly once. A call that moves nothing returns `null`.
- Inside a caller's session, this file does not wake the outbox relay. The caller does that after commit.
- `markSystemMove` supports only single-`from` events, because the announcement names the status the order left (`from[0]`).
- A canceled order never keeps stock. This is why `markPaid` checks `isPayable` before retaking units.
