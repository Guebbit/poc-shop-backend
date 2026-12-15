---
source: src/modules/delivery/services/cancel-remainder.ts
generated_at: 2026-12-14T12:32:09.788362+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/cancel-remainder.ts

## Purpose
Takes fulfillment orders out of play without shipping them. It covers two cases: canceling the unshipped remainder of one fulfillment order (a partial withdrawal by the buyer or staff, driven by `returns`), and canceling every fulfillment order of an order that was itself canceled. `delivery` only marks the lines. Money, stock and the Return record belong to `returns`, which drives `inventory` and `payments` in its own transaction.

## Key elements
- **`RemainderCancel`** is the result type of `cancelRemainder`.
  - Success: `{ ok: true, lines, waitingForStock, reportCanceled? }`.
  - Refusal: `{ ok: false, reason }`, where `reason` is `'not-found'`, `'nothing-shipped'` or `'nothing-to-cancel'`.
- **`cancelRemainder(fulfillmentOrderId, orderId, session, reason = buyer, actor?)`** cancels what has not shipped on one fulfillment order, inside the caller's transaction. In order, it:
  - Loads the fulfillment order and the order. It returns `not-found` if either is missing or the fulfillment order belongs to a different order.
  - Computes `remainderLines` and returns `nothing-to-cancel` if none are left.
  - If the order has not shipped, requires that another fulfillment order still has remainder lines. Otherwise it returns `nothing-shipped`, and the caller should cancel the whole order instead.
  - Sets `waitingForStock` when the fulfillment order is `on_hold` with hold reason `awaiting_stock`.
  - Claims the fulfillment order by `revision`. The claim writes the canceled lines, a status from `statusOfLines(…, false)`, the `cancelReason`, and unsets `holdReason` and `holdNote`.
  - Calls `reportProgress`, then `settleOrder` (with the current date and the actor), then `recordRemainderCanceled` and `announceCanceled`.
  - Returns the canceled `lines`, `waitingForStock`, and `reportCanceled` if settlement canceled the order.
- **`cancelAllForOrder(orderId)`** is the listener for `ORDER_CANCELED`.
  - It runs inside `runAct`.
  - It walks the order's fulfillment orders one at a time and skips any already `closed` or `canceled`.
  - It cancels the rest with reason `FulfillmentCancelReason.order`, then announces each one.
  - It resolves to `void`.

## Relationships
- **`../domain`** (`fulfillment.ts`, re-exported through `index.ts`) supplies the pure line helpers `remainderLines`, `withRemainderCanceled` and `statusOfLines`, plus the `ProductQuantity` type.
- **`../repository`** supplies `fulfillmentOrderRepository`, used for `findInSession`, `findByOrderId` and the revision-checked `claim`.
- **`./act`** supplies `refuse`, which throws the 409 `DELIVERY_NOT_SHIPPABLE` refusal when a claim is lost, and `runAct`, which provides the session for `cancelAllForOrder`.
- **`./announce`** supplies `announceCanceled` and `recordRemainderCanceled`.
- **`./progress`** supplies `reportProgress` and `settleOrder`.
- **`@modules/orders`** (`src/modules/orders/index.ts`, with `orders/services/index.ts` behind it) supplies the order service this file uses to read the order, including whether it has shipped.
- **`@types`** (`src/types/index.ts`) supplies `FulfillmentCancelReason`, `FulfillmentHoldReason` and `FulfillmentOrderStatus`.
- **`@api/error-codes`** supplies `ERROR_CODES`.
- Callers are `returns` (through `cancelRemainder`) and the `ORDER_CANCELED` event wiring (through `cancelAllForOrder`).

## Notes
- **Throws vs. returns:** every refusal is decided before the claim and returned as `ok: false`. A lost claim, or a failure after it, throws an `ActRefusal`. This aborts the caller's whole transaction, because returning after a claim would commit it with nothing around it.
- **Caller-owned transaction:** `cancelRemainder` uses the caller's `session`. `cancelAllForOrder` opens its own through `runAct`.
- **Deferred reporting:** `reportCanceled` is only returned when settlement canceled the order, which happens when every parcel was lost. The caller must invoke it after its own transaction commits, since it writes the audit row and the analytics event.
- **Completing an order:** canceling a remainder after all shipments had arrived makes the order `shipped` and `delivered` in the same transaction. Its withdrawal clock counts from now, the later of the last delivery and this cancel.
- **Resulting status:** `closed` if something shipped from the fulfillment order, `canceled` if nothing ever did.
- **Idempotency:** `cancelAllForOrder` is idempotent, so a redelivered event writes nothing. It claims sequentially because a transaction session does not take parallel operations. A claim that fails there is skipped silently, with no announcement.
- **Whole quantity assumption:** `cancelAllForOrder` relies on an order being cancelable only while nothing has shipped, so each fulfillment order still holds its whole quantity.
