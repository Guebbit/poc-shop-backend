---
source: src/modules/payments/services/refunds.ts
source_sha256: e589031fae7c4fb4ee94da9234735500e1252ace436ed15f856079b33cf6023f
context_sha256: ab29c22e8303fc5e6a0d0fa93b0ab1e126f467530d4ec18349832ec0e2f8865a
generated_at: 2026-12-14T13:43:02.881832+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/refunds.ts

## Purpose
This is the only place in the payments module that moves money out. It exposes the operator action (`refundPayment`) and the `order.canceled` listener's compensation (`refundForOrder`). Both go through `performRefund`. A refund is a record on the payment, opened before the provider is asked. It settles only after the provider confirms.

## Key elements
- `RefundRequest`: the input shape. Its fields are:
  - `amount`: optional. When absent, it means everything still refundable.
  - `reason`
  - `returnId`
  - `lines`
  - `shipping`
  - `capAtRemaining`: take at most what is left instead of refusing.
  - `due`: a legal deadline stamped on the record.
  - `cancelEventId`: the `order.canceled` event being answered.
  - `paidOutside`: staff say the money already went back outside the app.
- `CANCELLATION_REQUEST` and `LATE_PAYMENT_REQUEST`: frozen preset requests that refund everything left, with reason `cancellation` or `late_payment`.
- `OpenedRefund`: a newly opened refund record plus the payment as it stood right after.
- `RefundOutcome`: the result of one refund call, with `payment`, `leftOpen` and `refundId`.
- `failureReasonOf`: maps a provider error to a closed `RefundFailureReason`. A `PaymentProviderError` supplies its own code, and anything else is `unknown`. It logs the provider's wording, truncated to 500 characters, and never stores it. It words "no answer" differently from "refused" for `unknown` and `provider_unavailable`.
- `recordOwedByHand`: writes an audit row (`PAYMENT_REFUND_OWED_BY_HAND`) for a hand-paid refund. The actor is the caller, or the system when there is none.
- `leaveForOperator` (internal): opens a refund on a hand-paid payment and leaves it `pending`. It then writes the audit rows and returns `leftOpen: true`. It returns `null` when nothing was left to open.
- `announceOwedByHand` (internal): enqueues the `PAYMENT_REFUND_OWED_BY_HAND` outbox event in the opening transaction. It does this only for hand-recorded payments.
- `CANCEL_EVENT_WRITE_RETRIES` (5): how many times a stamped refund write may miss and be retried before the call throws.

The functions named in the header (`refundPayment`, `refundForOrder`, `performRefund`, `openRefund`, `refundOutside`, `auditRefundRequested`) are referenced in the visible part of the file. Their definitions are not shown here.

## Relationships
- **Settlement and sync:** it imports the settlement helpers from `./refund-settlement` (`announceRefund`, `settleRefund`, `settleWithin`, `recordRefundFailure`, `isFullyRefunded`, and others). It also imports `rereadRefund` from `./refund-sync`.
- **Domain rules:** it imports the predicates and constants (`exceedsRemaining`, `remainingOf`, `isHandRecorded`, `mayBeCanceled`, `refundRefusalOf`, and others) from `../domain`.
- **Providers:** it imports `paymentProviderRegistry` and `PaymentProviderError` from `../providers`.
- **Data access:** it uses `../repository` and `../model` types.
- **Config, events and audit:** it uses `../config` for the retry interval. It uses `../events` for `PAYMENT_REFUND_CANCELED` and `PAYMENT_REFUND_OWED_BY_HAND`. It uses `../audit` for the action names.
- **Money and time:** it uses `@domain-primitives/money` for arithmetic and formatting. It uses `@domain-primitives/time` for `MINUTE_MS`.
- **Outbox and events:** it uses `@kernel/outbox` (`enqueueOutboxEvent`, `announceInTransaction`, `nudgeOutbox`) and the `DomainEventMap` type from `@kernel/events`.
- **Transactions:** it uses `withTransaction` from `@infrastructure/runtime/database`.
- **Audit and permissions:** it uses `recordAudit` from `@infrastructure/observability/audit`. It uses `systemCallerContext` from `@kernel/permissions`.
- **Other infrastructure:** it uses the logger, the HTTP response helpers, and i18n (`t`).
- **Orders and shop:** it uses `orderService`, `ownOrderFlag` and `withdrawalRefundDueBy` from `@modules/orders`. It uses `shopTimezone` from `@modules/shop`.

## Notes
- **Race safety:** opening a record is one conditional write that also raises `amountRefunded`. Two racing refunds therefore cannot return more than was paid.
- **Failed refunds stay open:** a provider refusal leaves the record `failed`, not settled. The sweep retries it with the same idempotency key.
- **Payment status:** the payment stays `succeeded` however much goes back. `displayStatus` reads `refunded` once the records add up to `amount`. `addRefund`'s condition on `amountRefunded` is what prevents a double refund.
- **Provider dispatch:** the refund goes to the payment's own `provider`, not the deployment's configured one. A `manual` payment has no provider to ask. A real PSP refund goes back to the provider that took the money, even if the deployment has since switched.
- **Hand-paid payments:** their refunds stay `pending` for an operator. The only exception is `paidOutside`, where the record is born settled by hand. Receiving a parcel or withdrawing a basket does not settle one.
- **Redelivery:** a redelivered `order.canceled` event opens no second record, because the cancel event id is stamped on the payment in the same write.
