---
source: src/modules/payments/services/settlement.ts
source_sha256: dd243ce0dd3428bebc00522b81c82210e5d05e980877db0b96c99346c6070fbd
context_sha256: 31c992f52268459a60a792ff92ba1ea76e00135cac0a1eafa15ff3cca55237b4
generated_at: 2026-12-19T11:58:41.272488+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/settlement.ts

## Purpose
Single place where provider-reported payment state is reconciled into local payment and order state. The browser-driven confirm/sync path and the webhook path both funnel into `settlePayment`, so money is never reconciled by two drifting copies that could settle one order twice.

## Key elements
- `settlePayment`: the central reconciliation entry point, named in the module doc. Its body is past the visible part of the file.
- `Settlement` (interface): result of a settlement, used by callers to build an HTTP answer.
  - `payment`: the payment as it now stands.
  - `orderLost`: money arrived when the order could no longer be paid. A refund was attempted, but the caller still owes the client a refusal.
  - `transitioned`: true only if this call's own write moved the payment. A call that lost a race reports `false` and reports nothing.
- `receiptMismatch(payment, state)`: returns which of `currency`, `amount` and `paymentId` differ from the payment frozen at the intent. Amounts are compared in minor units via `toMinorUnits`. A field the provider did not report counts as differing.
- `mismatchFigures(state)`: the amount and currency to write over the frozen figures, so the refund returns what was collected. Currency is only included together with an amount.
- `settleMismatch(payment, state, fields)`: handles a provider `succeeded` that doesn't match the frozen payment.
  - In one transaction it conditionally marks the payment `succeeded` using `updateStatusIfIn` with `SUCCESS_SETTLEABLE_PAYMENT_STATUSES`.
  - In the same transaction it opens a refund with `CANCELLATION_REQUEST`, enqueues a `PAYMENT_AMOUNT_MISMATCH` outbox event, and calls `orderService.markMoneyReceived`.
  - After commit it nudges the outbox, increments `paymentAmountMismatchTotal` per field, logs an error and writes an audit record.
  - It then calls `returnMismatchedMoney`.
- `returnMismatchedMoney(orderId)`: cancels the order via `orderService.cancelForPaymentMismatchById`, then calls `performRefund`. Failures of either step are logged and swallowed.
- `SettlementOutcome` (type): what the settlement transaction decided, for work to do after commit. Its variants are `replay`, `paid` and `lost` (the last carries an optional `RefundRecord`).
- `PROVIDER_ID_MAX_LENGTH` (64): truncates the provider's payment id in the mismatch event.

## Relationships
- **Orders** (`@modules/orders`, `orders/friends/payments`): uses `orderService` (cancel on mismatch, `markMoneyReceived`) and imports `paymentSettled` and `markPaid`.
- **Outbox** (`@kernel/outbox`): `enqueueOutboxEvent` inside transactions, then `nudgeOutbox` after commit.
- **Database** (`infrastructure/runtime/database`): `withTransaction` supplies the mongoose session used for atomic writes.
- **Money** (`domain-primitives/money`): `toMinorUnits` for amount comparison.
- **Observability**: `logger` for errors, `recordAudit` for audit records, and `emitAnalyticsEvent`/`buildAnalyticsBase` are imported from the analytics module.
- **Permissions** (`@kernel/permissions`): `systemCallerContext('Payment')` is the actor on system-written audit records.
- **HTTP response** (`infrastructure/http/response`): `generateSuccess`/`generateReject` are imported to build responses.
- **i18n** (`infrastructure/i18n`): `t` is imported.
- **Payments siblings**:
  - `../repository` (`paymentRepository`)
  - `../providers` and `../providers/registry`
  - `../domain` (status sets)
  - `../metrics`
  - `./refunds` (`openRefund`, `performRefund`, `recordOwedByHand`)
  - `./external-refunds`
  - `./disputes`
  - `./announce`
  - `./errors`
  - `./scope`
  - `../config` (`bankTransferHoldHours`)
- `infrastructure/config/store` and `infrastructure/i18n/context`, `orders/domain/lifecycle` and `orders/services/index` are graph neighbors, but no use of them is visible in the shown portion.

## Notes
- Money that can't be verified is not accepted: a missing amount, currency or payment id from the provider counts as a mismatch.
- Mismatch handling writes conditionally, so exactly one of several racing calls reports and cancels. The others only answer that the order is no longer payable.
- The refund record is opened in the same transaction as the `succeeded` write, so recorded money is never durable without the record that returns it.
- Settlement transactions must be database-only (no provider calls or mail), because the driver re-runs the callback on transient errors.
- Failed cancels and refunds after a mismatch are logged, not thrown. The reservation expiry finishes a failed cancel and `retryOpenRefunds` finishes a failed refund.
- Provider-supplied strings that reach staff inboxes are truncated to 64 characters.
