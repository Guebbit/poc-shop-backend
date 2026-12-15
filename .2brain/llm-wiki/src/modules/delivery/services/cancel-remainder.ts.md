---
source: src/modules/delivery/services/cancel-remainder.ts
generated_at: 2026-12-15T06:13:03.715130+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/cancel-remainder.ts

## Purpose
Takes fulfillment orders out of play without shipping them. It covers two cases: canceling the unshipped remainder of one fulfillment order (a partial withdrawal by the buyer or staff, driven by `returns`), and canceling every fulfillment order of an order that was itself canceled. `delivery` only marks the lines. Money, stock and the Return record belong to `returns`, which drives `inventory` and `payments` in its own transaction.

## Key elements
- **`RemainderCancel`**: the result type of `cancelRemainder`.
  - Success: `{ ok: true, lines, waitingForStock, reportCanceled? }`. `waitingForStock` is true when the fulfillment order was `on_hold` with `awaiting_stock`, so the canceled quantity is a claim on the preorder allowance rather than shelf units. `reportCanceled` is present only when settlement canceled the whole order.
  - Refusal: `{ ok: false, reason }`, where `reason` is `'not-found'`, `'nothing-shipped'` or `'nothing-to-cancel'`.
- **`cancelRemainder(fulfillmentOrderId, orderId, session, reason = buyer, actor?)`**: cancels what has not shipped on one fulfillment order, inside the caller's transaction.
  - It decides every refusal before the claim:
    - The fulfillment order is missing or belongs to another order.
    - The order is missing.
    - No remainder is left.
    - Nothing has shipped and no other fulfillment order still has units. The whole order is then canceled instead.
  - It then claims the fulfillment order. The lines become `canceledQuantity` via `withRemainderCanceled`, the status is recomputed with `statusOfLines`, `cancelReason` is set, and `holdReason` and `holdNote` are unset.
  - After the claim it calls `reportProgress`, then `settleOrder`, then `recordRemainderCanceled` and `announceCanceled`.
- **`cancelAllForOrder(orderId)`**: the listener for `ORDER_CANCELED`. In its own `runAct` transaction it cancels every fulfillment order that is not already `closed` or `canceled`, with reason `FulfillmentCancelReason.order`. It announces each one it claims.

## Relationships
- **`../domain`** (`fulfillment.ts` via `index.ts`): supplies `remainderLines`, `withRemainderCanceled`, `statusOfLines` and the `ProductQuantity` type.
- **`../repository`**: `fulfillmentOrderRepository` provides `findInSession`, `findByOrderId` and `claim`. `claim` is an optimistic update on `revision`.
- **`./act`**: `refuse` throws the 409 `DELIVERY_NOT_SHIPPABLE` when a claim is lost. `runAct` opens the transaction for `cancelAllForOrder`.
- **`./announce`**: `recordRemainderCanceled` and `announceCanceled` write the audit/timeline record and announce the cancellation.
- **`./progress`**: `reportProgress` and `settleOrder` recompute the order summary and move the order when the cancel completes it. `settleOrder` returns the optional `reportCanceled` callback.
- **`@modules/orders`** (`orders/index.ts`, `orders/services/index.ts`): the order service is used to read the order, including whether anything has shipped.
- **`@types`**: the `FulfillmentCancelReason`, `FulfillmentHoldReason` and `FulfillmentOrderStatus` enums.
- **`returns`** (per the module doc): the caller of `cancelRemainder`, which supplies the session.

## Notes
- `cancelRemainder` never opens its own transaction. Refusals come back as `ok: false`, but a lost claim or any later failure throws. The throw aborts the caller's whole transaction, because returning would commit a claim with nothing around it.
- `reportCanceled` must be called by the caller after its transaction commits. It writes the audit row and the analytics event.
- If the remainder is canceled after every shipment had already arrived, the order becomes `shipped` and `delivered` in the same transaction. Its withdrawal clock counts from the later of the last delivery and this cancel.
- Resulting status is `closed` if something shipped from the fulfillment order and `canceled` if nothing ever did.
- `cancelAllForOrder` is idempotent, so a redelivered event writes nothing. It loops sequentially because a transaction session does not allow parallel operations. It relies on an order being cancelable only while nothing has shipped, so each fulfillment order still holds its whole quantity. A lost claim there is skipped silently, with no refusal.
