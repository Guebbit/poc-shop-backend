---
source: src/modules/payments/services/return-refunds.ts
source_sha256: a47be11e92f166ae8e0692a042801ae023c7ecbe274c0d762c9c97fa168becce
context_sha256: 7670b3cf1d1f4e0a9122844765a9e68e3a46d705eb49a80692d0a263cfdd767d
generated_at: 2026-12-14T13:43:26.750575+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/return-refunds.ts

## Purpose
This file is the door the `returns` module uses to ask the payments module for a refund. It has two steps. First, `openReturnRefund` opens the refund record inside the return's own database transaction. Second, `sendOpenedRefund` sends the refund after that transaction has committed. The refund record, the provider order and the sweep stay in `refunds.ts`. This file only checks permissions, clamps the amount and hands off.

## Key elements
- **`openReturnRefund(orderId, input, context, session)`** runs inside the return's transaction.
  - It returns `null` when the amount is zero, when there is no succeeded payment (`REFUNDABLE_PAYMENT_STATUS`), or when nothing is left to refund.
  - In the no-payment and nothing-left cases it also enqueues a `payment.return_refund_short` outbox event.
  - It checks permissions with `mayReturnMoney`. If `paidOutside` is set, it also checks `mayRefundOutside`. A failed check is audited with `auditForbidden`, and the function throws.
  - It builds a `RefundRequest` with `capAtRemaining: true`, so the amount is clamped to what the payment has left. The request carries `returnId`, `lines`, `shipping`, and optionally `due` and `paidOutside`.
  - It calls `openSettledOutside` when `paidOutside` is set, and `openRefund` otherwise. If either returns nothing, it throws because the payment moved under the return.
  - If the opened amount is less than the amount asked, it enqueues the short event with cause `used_up`.
  - It resolves to `{ refundId, byHand }`.
- **`OpenedReturnRefund`** is the result type: `refundId` and `byHand`. `byHand` is true when the payment is hand-recorded and the refund was not `paidOutside`.
- **`returnRefundState(orderId, returnId)`** looks up the refund for a return and resolves to `'none'`, `'open'` or `'settled'`. It resolves to `'settled'` only when the refund status is `RefundStatus.succeeded`.
- **`sendOpenedRefund(orderId, refundId, context)`** runs after the commit and resolves to `'settled'` or `'open'`.
  - It returns `'open'` if the payment or refund can't be found.
  - A refund that is already succeeded returns `'settled'`. If it was `paidOutside`, it is audited here through `announceRefund`.
  - Otherwise it audits the request with `auditRefundRequested`.
  - A hand-recorded payment goes to `recordOwedByHand` and returns `'open'`.
  - A card payment goes to `attemptKeepingGoing`, falling back to `settledElsewhere`.
  - Errors are caught and logged with `logger.error`. The payment sweep retries the refund.
- **`mayReturnMoney`** and **`mayRefundOutside`** are private permission helpers.
  - `mayReturnMoney` allows the system actor, `receive:Return`, or `create:Refund`. For a `cancellation` only, it also allows the order's buyer.
  - `mayRefundOutside` allows the system actor or `create:Refund`.
- **`announceShort`** is a private helper that enqueues the `payment.return_refund_short` outbox event with the asked and opened amounts, padded to the currency.

## Relationships
- **`./refunds`** supplies `openRefund`, `openSettledOutside`, `auditRefundRequested`, `attemptKeepingGoing`, `recordOwedByHand`, `settledElsewhere` and the `RefundRequest` type. All writes to refunds go through it.
- **`./refund-settlement`** supplies `announceRefund`, used for refunds that were settled by hand.
- **`../repository`** supplies `paymentRepository`, which is how the payment is read, with the session when inside the transaction.
- **`../domain`** supplies `isHandRecorded`, `REFUNDABLE_PAYMENT_STATUS`, `remainingOf` and the `RefundDue` type.
- **`../events`** supplies `PAYMENT_RETURN_REFUND_SHORT`, and **`../model`** supplies the `PaymentDocument` and `RefundLine` types.
- **`@kernel/outbox`** (`enqueueOutboxEvent`) writes the short event inside the return's transaction.
- **`@kernel/ability`** (`holds`) answers the permission checks.
- **`@infrastructure/observability/forbidden`** (`auditForbidden`) audits denied callers.
- **`@infrastructure/adapters/logger`** logs failed sends.
- **`@domain-primitives/money`** supplies `toMinorUnits` and `padDecimal` for amount comparison and formatting.
- **Returns module:** the doc comments say `returns` calls this file's exports. `src/modules/returns/services/cancel-remainder.ts` is a graph neighbor, and the comments mention a staff remainder cancel running under `create:Refund`. The visible content does not show the import itself.

## Notes
- The split into open and send is deliberate. The record is written atomically with the return, so nothing durable goes missing. The send happens after commit, and a failed send is left to the sweep.
- Audit for `paidOutside` refunds is written in `sendOpenedRefund`, after commit. The audit writer takes no session, so writing it inside the transaction would repeat on a retry and survive an abort.
- A zero amount, no payment, and nothing left do not throw. They return `null`. Missing permissions and a payment that moved during the transaction do throw, which aborts the return's transaction.
- A goodwill refund made earlier cannot cause an over-refund, because the amount is clamped to what remains.
- A `paidOutside` refund is born settled inside the transaction, so it is never `pending` for the sweep to send to the card.
- Saying that a refund was already paid outside needs `create:Refund`. `receive:Return` alone is not enough.
