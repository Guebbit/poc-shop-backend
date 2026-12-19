---
source: src/modules/payments/services/refunds.ts
source_sha256: df09a5f874f1eaa993317f18f10b380f36646387d57457a8a0af400783fbb0ef
context_sha256: 091cc0d6b3e223fdbf5254bfdaafc021b53a539f702f0993ecbdc53869a70120
generated_at: 2026-12-19T11:58:18.374019+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/refunds.ts

## Purpose
The single place in the payments module that moves money back to customers. It has two entry points: the operator action (`refundPayment`) and the `order.canceled` listener's compensation (`refundForOrder`). Both go through `performRefund`. A refund is recorded on the payment before the provider is asked, and it settles only after the provider confirms.

## Key elements
- **`RefundRequest`** is the input shape. Its fields are:
  - `amount`, which defaults to everything still refundable.
  - `reason`.
  - `returnId`.
  - `lines`.
  - `shipping`.
  - `capAtRemaining`, which takes at most what is left instead of refusing.
  - `due`, a legal deadline.
  - `cancelEventId`, the `order.canceled` event being answered.
  - `paidOutside`, which means staff say the money already went back, so the record is born settled by hand.
- **`CANCELLATION_REQUEST`** and **`LATE_PAYMENT_REQUEST`** are frozen requests that refund everything left, with reasons `cancellation` and `late_payment`.
- **`OpenedRefund`** is a freshly opened refund record plus the payment as it stood right after.
- **`RefundOutcome`** is `{ payment, leftOpen, refundId }`. `leftOpen` is true when the record was opened but not settled.
- **`failureReasonOf`** maps a provider error to a closed `RefundFailureReason`. A `PaymentProviderError` supplies its own code and anything else becomes `unknown`.
  - It logs the provider's wording, truncated to 500 characters (`MAX_ERROR_LENGTH`), and never stores it.
  - It words the log as "no answer" rather than "refused" for `unknown` and `provider_unavailable`.
- **`recordOwedByHand`** writes an audit row (`PAYMENT_REFUND_OWED_BY_HAND`) targeting the order. The actor is the caller, or the system when there is none.
- **`leaveForOperator`** opens a refund on a hand-paid payment and leaves it `pending` for an operator. It returns `null` if nothing was left to open. Otherwise it audits the request, records the owed-by-hand row, and returns `leftOpen: true`.
- **`announceOwedByHand`** enqueues a `PAYMENT_REFUND_OWED_BY_HAND` outbox event inside the opening transaction, only for hand-recorded payments.
- **`CANCEL_EVENT_WRITE_RETRIES`** (5) is the number of times a stamped refund write may miss and be retried.
- The excerpt also references `openRefund`, `auditRefundRequested`, `refundOutside` and `settleRefundByHand`. Their definitions fall outside it.

## Relationships
- **Domain and persistence:** `../repository` (`paymentRepository`), `../model` types, and `../domain` predicates and helpers such as `isHandRecorded`, `remainingOf`, `exceedsRemaining` and `refundRefusalOf`.
- **Settlement helpers:** `./refund-settlement` (`settleRefund`, `recordRefundFailure`, `announceRefund`, `stampOrder`, and others) and `./refund-sync` (`rereadRefund`). Also `./scope`, `./errors` and `../config`.
- **Providers:** `../providers` (`PaymentProviderError`) and `../providers/registry`.
- **Money and time:** `src/domain-primitives/money.ts` supplies the amount arithmetic and formatting. `src/domain-primitives/time.ts` supplies `MINUTE_MS`.
- **Events:** `src/kernel/outbox.ts` supplies `enqueueOutboxEvent`, `announceInTransaction` and `nudgeOutbox`. `src/kernel/events.ts` supplies the `DomainEventMap` type. `../events` supplies the payment refund event constants.
- **Transactions and permissions:** `src/infrastructure/runtime/database.ts` supplies `withTransaction`. `src/kernel/permissions.ts` supplies `systemCallerContext`.
- **Audit and logging:** `src/infrastructure/observability/audit.ts` (`recordAudit`), `src/infrastructure/adapters/logger.ts`, and `../audit` for the action names.
- **Responses and i18n:** `src/infrastructure/http/response.ts` (success and reject builders, `fieldError`) and `src/infrastructure/i18n/index.ts` (`t`).
- **Other modules:** `@modules/orders` (`orderService`, `withdrawalRefundDueBy`) and `@modules/shop` (`shopTimezone`).
- **Imports with no use in the excerpt:** `src/modules/audit-logs/service.ts`, `src/modules/cart/services/items.ts`, `src/infrastructure/i18n/context.ts`, `scenarios/support/live-broker.ts` and `scripts/contracts/frontend-links-assembly.ts` are graph neighbors. The excerpt shows no direct interaction with them.

## Notes
- **Race safety:** opening a record is one conditional write that also raises `amountRefunded`, so two racing refunds cannot return more than was paid.
- **Failures:** a provider refusal leaves the record `failed` but open. The sweep retries it with the same idempotency key.
- **Status:** the payment stays `succeeded` however much is refunded. `displayStatus` reads `refunded` once the records add up to `amount`. `addRefund`'s condition on `amountRefunded` is what prevents a double refund.
- **Provider choice:** dispatch uses the payment's own `provider`, not the deployment's configured one. A `manual` payment has no provider to ask, and a real refund goes back to whichever provider took the money.
- **Hand-paid payments:** a hand-paid refund is not settled automatically. Only `paidOutside` settles it on the spot, and every other caller leaves it `pending` for an operator. The `needs-attention` list (`GET /payments/attention`) shows it.
- **Redelivery:** a redelivered cancel event opens no second record, because the record reserves the amount and `cancelEventId` is stamped on the payment in the same write.
