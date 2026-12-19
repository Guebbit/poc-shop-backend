---
source: src/modules/delivery/services/cancel-remainder.ts
generated_at: 2026-12-19T11:29:19.141090+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/cancel-remainder.ts

## Purpose
Takes fulfillment orders out of play without shipping them. It covers two cases: canceling the unshipped remainder of one fulfillment order (a partial withdrawal by the buyer or staff, driven by `returns`), and canceling every fulfillment order of an order that was itself canceled. `delivery` only marks the lines. Money, stock and the Return record belong to `returns`, which drives `inventory` and `payments` in its own transaction.

## Key elements
- `cancelRemainder(fulfillmentOrderId, orderId, session, reason = buyer, actor?)` cancels the unshipped remainder inside the **caller's** transaction. It returns a `RemainderCancel`.
  - Refusals are decided before the claim and returned as `ok: false`:
    - `not-found`: the fulfillment order is missing or belongs to another order, or the order is missing.
    - `nothing-to-cancel`: no remainder lines are left.
    - `nothing-shipped`: nothing has shipped and no other fulfillment order has remaining units. The whole order must be canceled instead.
  - Otherwise it does the following:
    - Sets the lines to canceled with `withRemainderCanceled`.
    - Recomputes the status with `statusOfLines`.
    - Stores `cancelReason`.
    - Unsets `holdReason` and `holdNote`.
    - Claims the fulfillment order with an optimistic `revision` check.
    - Reports progress.
    - Settles the order.
    - Records the cancel.
    - Announces it.
  - On success it returns `{ ok: true, lines, waitingForStock, reportCanceled? }`.
- `RemainderCancel` is the result union. `waitingForStock` is true when the order was `on_hold` with `awaiting_stock`. In that case the canceled amount is a claim on the preorder allowance, not shelf units. `reportCanceled` is present only if settlement canceled the order.
- `cancelAllForOrder(orderId)` is the `ORDER_CANCELED` listener. Inside `runAct` it claims each fulfillment order one after another with `cancelReason: order`. Orders already `closed` or `canceled` are skipped, so redelivered events write nothing. It announces each one it claims.

## Relationships
- **`../domain`** (`domain/index.ts`, `domain/fulfillment.ts`): supplies `remainderLines`, `withRemainderCanceled`, `statusOfLines` and the `ProductQuantity` type.
- **`../repository`**: `fulfillmentOrderRepository` provides `findInSession`, `findByOrderId` and `claim`.
- **`./act`**: `refuse` throws the 409 `DELIVERY_NOT_SHIPPABLE` when the claim is lost. `runAct` supplies the transaction for `cancelAllForOrder`.
- **`./announce`**: `recordRemainderCanceled` and `announceCanceled` write the record and announce the cancel.
- **`./progress`**: `reportProgress` and `settleOrder` update the order summary and may complete or cancel the order.
- **`@modules/orders`** (`orders/index.ts`): the `orderService` it imports is used to read the order, including whether it has shipped.
- **`@types`**: provides the `FulfillmentCancelReason`, `FulfillmentHoldReason` and `FulfillmentOrderStatus` enums.

## Notes
- A lost claim, or a failure after the claim, throws (`ActRefusal`) and aborts the caller's whole transaction. Returning `ok: false` there would commit a claim with nothing around it.
- If the cancel completes the order, for example when every shipment had already arrived, the order becomes `shipped` and `delivered` in the same transaction. Its withdrawal clock counts from now.
- `reportCanceled` must be called by the caller **after** its transaction commits. It writes the audit row and the analytics event.
- `cancelAllForOrder` relies on an order being cancelable only while nothing has shipped. Every fulfillment order therefore still holds its whole quantity and ends `canceled`.
- `cancelAllForOrder` loops sequentially because a transaction session does not support parallel operations.
- In `cancelAllForOrder`, a claim that returns nothing is skipped silently. It does not throw.
