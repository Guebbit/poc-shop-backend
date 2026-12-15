---
source: src/modules/payments/services/settlement.ts
source_sha256: 94b91c21d5c255a019a28a240d68965f3f38fbf1caf71c151d923d046e9a0e51
context_sha256: 5ec3f2a211ed437e02ebad547d364e02cf1c94d0bb57ba96066b0f9321c69f7d
generated_at: 2026-12-15T06:27:45.764800+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/settlement.ts

## Purpose
This file is the single place where a provider's report about a payment is reconciled with the local payment and order. The browser-driven confirm/sync path and the webhook path both end in `settlePayment`. The module comment gives the reason: two copies would drift, and drifted copies could settle one order twice.

## Key elements
- **`settlePayment`**: named in the module doc as the one reconciliation entry point. Its body is past the visible portion of the file.
- **`Settlement`** (interface, not exported): the result of a settlement.
  - `payment`: the payment as it now stands.
  - `orderLost`: the money arrived when the order could no longer be paid. A refund was attempted, but the caller still owes its client a refusal.
  - `transitioned`: whether this call's own write moved the payment. A call that lost the race reports `false`.
- **`receiptMismatch(payment, state)`**: returns which of `currency`, `amount` and `paymentId` differ between the frozen payment and the provider's `succeeded`.
  - Amounts are compared in minor units via `toMinorUnits`.
  - A field the provider did not report counts as differing.
- **`mismatchFigures(state)`**: the amount and currency to write over the frozen figures, so the refund returns what was collected. A currency is only included together with an amount.
- **`settleMismatch(payment, state, fields)`**: handles a success that is not the payment that was frozen.
  - In one transaction it does a conditional `updateStatusIfIn` to `succeeded`, using `SUCCESS_SETTLEABLE_PAYMENT_STATUSES`.
  - In the same transaction it calls `openRefund` with `CANCELLATION_REQUEST`, enqueues a `PAYMENT_AMOUNT_MISMATCH` outbox event, and calls `orderService.markMoneyReceived`.
  - After the commit it nudges the outbox, increments `paymentAmountMismatchTotal` per field, logs an error, and records an audit entry.
  - Then it calls `returnMismatchedMoney`.
  - If the conditional write loses the race, it returns `orderLost: true, transitioned: false`.
- **`returnMismatchedMoney(orderId)`**: cancels the order with `orderService.cancelForPaymentMismatchById`, then calls `performRefund`. Failures at either step are logged and swallowed. A failed cancel is left to the reservation expiry, and a failed refund to `retryOpenRefunds`.
- **`PROVIDER_ID_MAX_LENGTH` (64)**: the provider payment id in the mismatch event is truncated to this length. The schema's `maxLength` says the same.
- **`SettlementOutcome`** (type): the settlement transaction's decision. It is `replay`, `paid`, or `lost` (with an optional `RefundRecord`).
- The file also documents an atomic success-branch step, which is database-only. It covers the payment's `succeeded` write, the order's `paid` move and stock commit, timeline and outbox rows, and, when the order can't be paid, an open refund for the full amount. The rest of the file is not visible here.

## Relationships
- **`./refunds`**: supplies `openRefund`, `performRefund`, `recordOwedByHand`, `CANCELLATION_REQUEST` and `LATE_PAYMENT_REQUEST`.
- **`src/modules/payments/providers/index.ts`**: supplies `providerNamed`, `WebhookRejected` and the `ProviderPaymentState`, `ProviderDisputeState` and `ProviderWebhookEvent` types. The registry comes from `../providers/registry`.
- **`@modules/orders`**: supplies `orderService`, `paymentSettled` and `markPaid`, which move the order. `settleMismatch` and `returnMismatchedMoney` call `orderService` directly.
- **`../repository`** (`paymentRepository`): the conditional status writes and lookups.
- **`../domain`**: supplies the status sets and `isHandRecorded`.
- **`@kernel/outbox`**: transactional events through `enqueueOutboxEvent` and `nudgeOutbox`.
- **Observability and runtime**: the analytics, audit, metrics and `withTransaction` imports.
- **`./external-refunds`, `./disputes`, `./announce`, `./errors`, `./scope`**: imported for use further down the file. Their use is not visible in the shown portion.
- The graph also lists `effects.ts`, `intent.ts`, `offline.ts`, `src/modules/payments/services/index.ts` and `docs/understand/defences/business-logic.md`. The visible portion shows no interaction with them.

## Notes
- Money that cannot be verified is not accepted: a missing provider amount counts as a mismatch.
- On a mismatch no `payment.succeeded` is announced, no stock is committed and no invoice is issued.
- Writes are conditional on the current status. Of several racing calls, only one transitions the payment and reports. The others see `transitioned: false`.
- The settlement transaction callback must stay database-only, because the driver re-runs it on transient errors. Provider calls and mail would otherwise happen twice.
- The "Stryker disable/restore" comments around logging mark those blocks as excluded from mutation testing.
