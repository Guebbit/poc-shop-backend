---
source: src/modules/orders/services/purchase-hold.ts
source_sha256: bd4d7a5ae290e1349fc006df79a5eda4282ad644553e4dbd412dadf6f389bc59
context_sha256: bcc84812f8cb7ff490302ed2736a1aab9871fb0607a5ad668cff1d1597dc32c1
generated_at: 2026-12-15T06:22:17.462849+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/purchase-hold.ts

## Purpose
Implements the shop's automatic response to repeated order cancellations. It reacts to the `order.canceled` event and counts a buyer's recent cancellations. Depending on the result, it either places a purchase hold, which closes the buyer's next checkout, or flags the account for staff review. Every cancel is still processed normally. The rule only affects what happens afterwards. Staff are notified when a pause is placed.

## Key elements
- `considerPurchaseHold({ orderId, cause })` is the only export and the event handler for `order.canceled`.
  - It ignores causes other than `customer`, `withdrawal` and `reservation_expired`.
  - It loads the order and skips orders with no `userId`, such as walk-in orders or erased accounts.
  - It then runs the count and acts on the result.
  - Any failure is caught and logged with `logger.error`. The returned promise never rejects.
- `COUNTED_CAUSES` is the set of causes that can move either count. Staff, erasure and payment-mismatch cancels are excluded.
- `Findings` has `pauseUntil` (a `Date` or `undefined`) and `review` (a boolean).
- `findingsFor(userId, now)` finds the counting start with `purchaseHoldCountingSince`. It fetches the buyer's canceled order IDs, split into `paid` and `unpaid`, and gets the cancel times for each group from `orderEventRepository.findBuyerCancelTimes`. It passes each set of times to `purchaseHoldUntil` with the configured limit and window.
  - Unpaid cancels (including expired reservations) can produce `pauseUntil`.
  - Paid cancels can only produce `review`.
- `actOn(userId, findings)` applies the result.
  - If `pauseUntil` is set, it calls `takeAutomaticPurchaseHold`. If a hold was actually taken, it emits `ORDER_PURCHASE_HOLD_PLACED` with `tenantId`, `userId` and `until` as an ISO string.
  - Otherwise, if `review` is set, it calls `flagPurchaseHoldReview` without pausing.
  - Both calls use `systemCallerContext('PurchaseHold')`.

## Relationships
- `src/modules/orders/config.ts` supplies `purchaseHoldCancelCount()` and `purchaseHoldWindowDays()`, the limit and the window.
- `src/modules/orders/domain/index.ts` supplies `purchaseHoldUntil`, which decides whether a set of cancel times reaches the limit within the window and when a hold would end. `src/modules/orders/domain/purchase-hold.ts` is a related graph neighbor.
- `src/modules/orders/repository.ts` supplies `orderRepository` (`findById`, `findCanceledIdsOf`) and `orderEventRepository` (`findBuyerCancelTimes`).
- `src/modules/orders/services/purchase-hold-records.ts` supplies the persistence steps: `purchaseHoldCountingSince`, `takeAutomaticPurchaseHold` and `flagPurchaseHoldReview`.
- `src/modules/orders/events.ts` supplies the `ORDER_PURCHASE_HOLD_PLACED` event name.
- `src/kernel/events.ts` supplies `emitDomainEvent` and the `DomainEventMap` payload types.
- `src/kernel/access/tenant.ts` supplies `DEPLOYMENT_TENANT_ID`, used in the emitted event.
- `src/kernel/permissions.ts` supplies `systemCallerContext`.
- `src/infrastructure/adapters/logger.ts` supplies `logger`, used to log failures.
- `src/modules/orders/services/index.ts` is a neighbor in the graph. The file itself shows no interaction with it.

## Notes
- The count is derived from the timeline rows rather than kept as a counter. A failed check is therefore harmless, because the next cancel finds the same cancels and acts then. Rejecting would hold back the order's later events, such as the refund mail.
- Redelivery is safe (at-least-once). A taken hold restarts the count at its own `setAt`. A flag that is already set is left alone, so staff are not told twice.
- Paid cancellations never pause an account, because cancelling before dispatch is a statutory withdrawal. They only flag the account for review. A flag alone is found through the held-accounts list. No staff event is emitted for it.
- Cancels through the cancel button and through returns (withdrawal) count the same way.
- Further background is in `docs/modules/orders.md#the-purchase-hold`.
