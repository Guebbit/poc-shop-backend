---
source: src/modules/orders/services/purchase-hold.ts
generated_at: 2026-12-14T13:26:36.027945+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/purchase-hold.ts

## Purpose
Implements the shop's automatic response to repeated order cancellations. It reacts to the `order.canceled` event and counts a buyer's recent cancellations. Depending on the result, it either places a purchase hold, which closes the buyer's next checkout, or only flags the account for staff review. Every cancel is still processed normally. The rule only affects the next checkout or the account's review flag.

## Key elements
- `considerPurchaseHold({ orderId, cause })` is the exported event handler.
  - It ignores causes outside `COUNTED_CAUSES` (`customer`, `withdrawal`, `reservation_expired`).
  - It loads the order and skips orders with no `userId`, such as walk-in orders or erased accounts.
  - It runs `findingsFor`, then `actOn`.
  - Errors are caught and logged with `logger.error`, so the returned promise never rejects.
- `COUNTED_CAUSES` is the set of causes that can move either count. Staff, erasure and payment-mismatch causes are excluded.
- `Findings` is the result shape: `pauseUntil` (a `Date` or `undefined`) and `review` (a boolean).
- `findingsFor(userId, now)` counts cancellations since `purchaseHoldCountingSince`.
  - It splits the buyer's canceled order ids into paid and unpaid with `orderRepository.findCanceledIdsOf`.
  - It fetches cancel times for each group with `orderEventRepository.findBuyerCancelTimes`.
  - It evaluates each group with `purchaseHoldUntil`, using the configured count and window.
  - Unpaid cancels determine `pauseUntil`. Paid cancels determine `review`.
- `actOn(userId, findings)` carries out the result.
  - If `pauseUntil` is set, it calls `takeAutomaticPurchaseHold`. When a hold was actually taken, it emits `order.purchase_hold_placed` with `DEPLOYMENT_TENANT_ID`, `userId` and an ISO `until`.
  - If only `review` is set, it calls `flagPurchaseHoldReview`, which does not pause the account.
  - Otherwise it does nothing.

## Relationships
- `../config` supplies `purchaseHoldCancelCount()` and `purchaseHoldWindowDays()`, the limit and window.
- `../domain` supplies `purchaseHoldUntil`, the pure threshold and window calculation.
- `../repository` supplies `orderRepository` (`findById`, `findCanceledIdsOf`) and `orderEventRepository` (`findBuyerCancelTimes`).
- `./purchase-hold-records` handles the hold and flag writes (`takeAutomaticPurchaseHold`, `flagPurchaseHoldReview`) and the count baseline (`purchaseHoldCountingSince`).
- `../events` defines `ORDER_PURCHASE_HOLD_PLACED`. `@kernel/events` provides `emitDomainEvent` and the `DomainEventMap` type, which types the `order.canceled` payload.
- `@kernel/permissions` provides `systemCallerContext('PurchaseHold')`, the caller context for writes.
- `@kernel/access/tenant` provides `DEPLOYMENT_TENANT_ID`.
- `@infrastructure/adapters/logger` is used to log failures.

## Notes
- **Paid vs. unpaid:** paid cancellations never pause an account, because cancelling before dispatch is a statutory withdrawal. They only set the review flag.
- **Idempotency:** delivery is at-least-once. A taken hold restarts the count at its own `setAt`, and an already-set flag is left alone. The staff event is emitted only when a hold was actually taken.
- **Errors:** errors are swallowed on purpose. The count is derived from state rather than kept as a counter, so the next cancel recovers. Rejecting here would also block the order's later events, such as the refund mail.
- **Review-only flags:** an account flagged only for review does not emit an event. It is found through the held-accounts list.
- Further background is in `docs/modules/orders.md#the-purchase-hold`.
