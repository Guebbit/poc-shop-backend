---
source: src/modules/payments/services/errors.ts
source_sha256: afb781363b943a26faeaa71cdba806ba8cfe3fd241d4fdf57cec20d1ce4dbb1b
context_sha256: 8685afa69137fdeec326a1c48147c72e58d7b8481210e5b2425c623979056925
generated_at: 2026-12-19T11:57:17.496977+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/errors.ts

## Purpose
Central place for the refusals that the payments services answer with. It is deliberately a leaf module. It has no persistence imports, so any file in `services/` can import it without adding a dependency edge to anything else. It holds three ready-made HTTP rejects and two error classes.

## Key elements
- `notPayable()` returns a 409 reject with code `ERROR_CODES.PAYMENT_ORDER_NOT_PAYABLE` and the message `payments.order-not-payable`. It covers three cases and gives the same answer for each:
  - the order failed `@modules/orders`' `isPayable` check before any write;
  - the order changed between that check and the write;
  - the money bounced back because the order was gone by the time it landed.
- `paymentNotFound()` returns a 404 reject with `payments.not-found`. It is used when the payment does not exist or the caller may not see it.
- `orderNotFound()` returns a 404 reject with `payments.order-not-found`. It is used when an order named by a payment act does not exist or the caller may not see it.
- `RefundLeftOpenError` is thrown when the provider refused a refund, or never answered, after the application had already recorded it. It extends `Error`, takes the original `cause` and a `refundId`, and keeps the provider's message. The record is left `failed`: open, held in `amountRefunded`, and retried by the refund sweep with the same idempotency key.
- `WebhookProviderUnknownError` is thrown when a webhook names a provider with no installed adapter. It exposes `providerName`, and its message is `No payment provider is installed under "<name>"`. The controller answers it with a 404.

## Relationships
- It depends on `src/infrastructure/http/response.ts` (`generateReject`, `ResponseReject`) to build the rejects.
- It depends on `src/infrastructure/i18n/index.ts` (`t`) for the message text, and on `@api/error-codes` for `PAYMENT_ORDER_NOT_PAYABLE`.
- `src/modules/payments/controllers/post-payment-webhook.ts` is the consumer that answers `WebhookProviderUnknownError` with a 404.
- The `services/` siblings (`intent.ts`, `offline.ts`, `reconcile.ts`, `refunds.ts`, `external-refunds.ts`, `settlement.ts`, `view.ts`) and `src/modules/payments/services/index.ts` sit alongside this file in the graph. They are expected to share these refusals.
- `src/modules/payments/tests/integration/service.test.ts` is also a graph neighbor.

## Notes
- The reject helpers are functions, not constants. `t()` runs on each call, so the message follows the current request's locale.
- The distinction between the three `notPayable` cases is intentionally hidden from clients.
- For `RefundLeftOpenError`, a caller that only needs the money to move eventually may log it and continue. Any other error means the record may not exist, or its state is unknown.
