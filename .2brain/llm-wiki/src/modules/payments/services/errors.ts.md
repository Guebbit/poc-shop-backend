---
source: src/modules/payments/services/errors.ts
source_sha256: afb781363b943a26faeaa71cdba806ba8cfe3fd241d4fdf57cec20d1ce4dbb1b
context_sha256: 68e833289a13b1ad2c77e17f7d9fe9654ff1bdd8849153400351c266c5185354
generated_at: 2026-12-15T06:27:13.585083+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/errors.ts

## Purpose
Central place for the refusals and error types that payment services share. It is deliberately a leaf: it has no persistence imports, so any file in `services/` can import it without adding a dependency edge to anything else there. It covers the "this order can no longer be paid" refusal, the not-found refusals, and two error classes for specific failure cases.

## Key elements
- `notPayable()` returns a 409 `ResponseReject` carrying `ERROR_CODES.PAYMENT_ORDER_NOT_PAYABLE` and the i18n message `payments.order-not-payable`. Three cases share this one code and message:
  - the order failed `@modules/orders`' `isPayable` check before any write;
  - the order moved between that check and the write;
  - the money bounced back because the order was gone by the time it landed.
- `paymentNotFound()` returns a 404 reject (`payments.not-found`) for a payment that doesn't exist or that the caller may not see.
- `orderNotFound()` returns a 404 reject (`payments.order-not-found`) for an order named by a payment act that doesn't exist or that the caller may not see.
- `RefundLeftOpenError` (extends `Error`) means the provider refused or never answered a refund that the application had already recorded.
  - Its message is taken from the `cause`.
  - It exposes `refundId`.
  - The record is left `failed`, open, held in `amountRefunded`, and retried by the refund sweep with the same idempotency key.
- `WebhookProviderUnknownError` (extends `Error`) means a webhook arrived for a provider name with no installed adapter. It exposes `providerName`. The controller answers 404.

## Relationships
- Imports `t` from `@infrastructure/i18n` for the messages, `generateReject` and `ResponseReject` from `@infrastructure/http/response` to build the rejects, and `ERROR_CODES` from `@api/error-codes`.
- Sibling services in `src/modules/payments/services/` (`intent.ts`, `offline.ts`, `refunds.ts`, `external-refunds.ts`, `view.ts`) and `src/modules/payments/services/index.ts` are the neighbors that can use these helpers.
- `src/modules/payments/controllers/post-payment-webhook.ts` is the neighbor tied to `WebhookProviderUnknownError`, since the controller is what answers 404 for it.
- `src/modules/payments/tests/integration/service.test.ts` is also a graph neighbor.
- The file itself doesn't show which neighbor uses which export.

## Notes
- `notPayable()` gives clients the same code and message whichever of the three causes triggered it, so they can't tell the cases apart.
- Handling `RefundLeftOpenError`:
  - A caller that only needs the money to move eventually may log it and carry on.
  - Any other error means the refund record may not exist or its state is unknown.
  - The `refundId` lets a request respond with the open record.
- The reject helpers are functions, not constants, so `t()` is evaluated on each call. This matters because `t` is context-based.
