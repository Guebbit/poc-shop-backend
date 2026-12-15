---
source: src/modules/payments/services/settlement.ts
source_sha256: 7b961670d201af7e9bc40cfa075f7af168ba784b6b64a85c3c7da875caaf5592
context_sha256: 9eccc495d76d0b084eeda443fb5432e5b4eb55850367cc22692cf5a60b040571
generated_at: 2026-12-14T13:43:37.685448+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/settlement.ts

## Purpose
Reconciles what the payment provider reports about a payment. The browser-driven confirm/sync path and webhook deliveries both funnel into `settlePayment`, which the module doc calls the one place money is reconciled. Keeping a single copy prevents drifted copies from settling one order twice.

## Key elements
- **`settlePayment`**: the central reconciliation entry point, named in the module doc. Its body is not in the visible portion of the file.
- **`Settlement`** (interface): the result handed to callers so they can build an HTTP answer. It has three fields:
  - `payment`: the payment as it now stands.
  - `orderLost`: the money arrived when the order could no longer be payable. The caller owes its client a refusal either way.
  - `transitioned`: whether this call's own write moved the payment. A call that lost a race reports `false`.
- **`receiptMismatch(payment, state)`**: returns which of `currency`, `amount` and `paymentId` differ between the frozen payment and the provider's `succeeded` state.
  - Amounts are compared in minor units via `toMinorUnits`.
  - A missing `amountReceived` counts as a mismatch.
- **`mismatchFigures(state)`**: builds the amount and currency to write over the frozen figures, so the refund returns what was collected. A currency is only included together with an amount.
- **`settleMismatch(payment, state, fields)`**: handles a success that does not match the frozen payment.
  - In one transaction it does a conditional `updateStatusIfIn` to `succeeded`, opens a refund (`openRefund` with `CANCELLATION_REQUEST`), enqueues a `PAYMENT_AMOUNT_MISMATCH` outbox event, and calls `orderService.markMoneyReceived`.
  - After the commit it nudges the outbox, increments `paymentAmountMismatchTotal` per field, logs an error, and records an audit entry.
  - It then calls `returnMismatchedMoney`.
  - The conditional write means only one of several racing calls reports and cancels.
- **`returnMismatchedMoney(orderId)`**: cancels the order with `cancelForPaymentMismatchById`, then calls `performRefund`. Failures of either step are logged and swallowed.
- **`SettlementOutcome`** (type): the result of the settlement transaction, used for post-commit work. Its kinds are `replay`, `paid` and `lost`, and `lost` carries an optional `RefundRecord`.
- **`PROVIDER_ID_MAX_LENGTH`** (64): the provider payment id in the mismatch event is truncated to this length.

The file also imports helpers for refunds, disputes, declines, webhooks and providers. Their use is beyond the visible portion.

## Relationships
- **`@modules/orders`, `orders/friends/payments`**: imports `orderService` (`cancelForPaymentMismatchById`, `markMoneyReceived`), `paymentSettled` and `markPaid`.
- **`@domain-primitives/money`**: `toMinorUnits` for amount comparison.
- **`@kernel/outbox`**: `enqueueOutboxEvent` inside the transaction and `nudgeOutbox` after commit.
- **`@infrastructure/runtime/database`**: `withTransaction`.
- **`@infrastructure/observability/audit`, `observability/analytics`**: `recordAudit` is used in the visible code. The analytics emitters are imported.
- **`@kernel/permissions`**: `systemCallerContext('Payment')` is the actor for audit records.
- **`@infrastructure/adapters/logger`**: error logging.
- **`@infrastructure/http/response`, `i18n`**: response helpers and translation, imported for the HTTP-facing paths.
- **`../repository`, `../providers`, `./refunds`**: payment persistence, provider state and webhook types, and the refund helpers.

## Notes
- Money that cannot be verified is not accepted. A provider success that differs from the frozen payment in amount, currency or payment id cancels the order and refunds it, with no stock commit, no `payment.succeeded` announcement and no invoice.
- Races are resolved by conditional writes. Losing callers report nothing, as `transitioned` shows.
- The success transaction callback must touch the database only, with no provider calls or mail. The driver re-runs it on transient errors.
- A failed cancel is finished by the reservation expiry. A failed refund is finished by `retryOpenRefunds`.
- The refund record is written in the same transaction as the `succeeded` mark, so received money is never durable without the record that returns it.
- The `Stryker disable` markers around the logging calls exclude them from mutation testing.
