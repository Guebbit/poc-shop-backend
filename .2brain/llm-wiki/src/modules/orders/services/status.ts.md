---
source: src/modules/orders/services/status.ts
source_sha256: 09cac252feb13dd5a6f185e850d8c1259eb044274793daef33cb40196bdb5f02
context_sha256: f2c8244e384cd1735357903b73c3204b7b4110bdae06a6f924cd21cc358bface
generated_at: 2026-12-14T13:27:20.617246+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/status.ts

## Purpose
Handles status moves that other modules *report* to `orders` (`payments` settling money, `delivery` recording shipment handover and arrival). `orders` is the only status writer in the application. A reporting module asks for the move, and this file decides whether it still applies. If it does, the file writes it and announces it through the outbox.

## Key elements
- **`MOVE_ROW`**: maps system moves to the timeline row each leaves. `process` gives `processing` and `ship` gives `shipped`. `reopen` and `reship` leave no row, because the loss or return that caused them has its own.
- **`announceMove`** (internal): writes and announces a move. It uses `announceWithin` when the caller supplies a session, and `announceInTransaction` otherwise.
- **`markSystemMove`** (internal): the shared shape for `process`, `ship`, `reopen` and `reship`.
  - It reads `from` and `to` from `ORDER_EVENTS[event]`.
  - It makes a conditional `orderRepository.updateStatusIfIn` write wrapped in `withTimeline`.
  - It announces via `statusChangedEvent`.
  - It returns `null` if this call did not move the order. Racing callers therefore land and announce the move exactly once.
- **`Retaken`** and **`settleRetaken`** (internal): the tail of a late payment once its units are back. If the `paid` write wins, stock is committed with `inventoryService.commitForOrder`. If a racing move won, retaken units are released again (unless the retake was `none`) and the result is `null`.
- **`markPaid(orderId, paymentMethod?, by?, session?)`** (exported, `@internal`, friend-only to `payments`): reports that a payment settled.
  - It uses `orderRepository.markPaid`, not `markSystemMove`, because `paid` also stamps `paidAt`.
  - It checks the order is still payable (`isPayable`).
  - It calls `inventoryService.retakeReleasedForOrder` first. If that is `short`, it returns `null`, so the payment is refunded and the late cancel ends the order.
  - It adds a `paid` timeline entry carrying the method.
- **`markProcessing`** (exported): reports that fulfillment started. Called by `delivery`.
- **`markShipped`** (exported): reports that the last unit left. Called by `delivery` inside its own transaction after it writes the shipment.
- **`markReopened`** (exported): moves a `shipped` order back to `processing` after a lost shipment. It is reached through `reopenForFulfillment`, which is referenced in its docblock.
- The visible part of the file also documents a replacement-under-guarantee move (`reship`). Its export is cut off in the visible content.

## Relationships
- **`@kernel/outbox`**: provides `announceInTransaction`, `announceWithin` and the `OutboxAnnouncements` type, which carry the `ORDER_STATUS_CHANGED` announcements.
- **`@modules/inventory`**: supplies `retakeReleasedForOrder`, `commitForOrder` and `releaseForOrder`, which keep stock consistent with `paid` and `canceled`. `inventory` also refreshes its own stock cache.
- **`../domain`** (`lifecycle`, `fulfillment`, `projections`): supplies `ORDER_EVENTS`, `isPayable`, the settlement and clock helpers, and the types used here.
- **`../config`**: supplies `withdrawalPeriodDays`.
- **`./announce`**, **`./timeline`**, **`./cancel`**: supply `statusChangedEvent`, `withTimeline`, and `CANCEL_CAUSES` / `afterCancel`.
- **`../repository`** and **`../events`**: provide the conditional status writes and the `ORDER_CANCELED` / `ORDER_STATUS_CHANGED` events.
- **`invoicing`** subscribes to `ORDER_STATUS_CHANGED` to issue the invoice when an order is paid. Its integration tests are graph neighbors.
- **`payments`** (via `settlePayment`) and **`delivery`** call the `mark*` functions. The delivery integration test is a neighbor.

## Notes
- Every write is conditional on the current status, so redelivered webhooks and retried scans are idempotent. A `null` return means "not moved".
- When a `session` is passed, the caller must wake the outbox relay after it commits. Without one, the move opens its own transaction.
- `markPaid` can return `null` for a late payment when the units can't be retaken. That sends the payment down the refund path.
- Callers pass the actor (a staff member) for the timeline. It is absent for system and provider moves.
