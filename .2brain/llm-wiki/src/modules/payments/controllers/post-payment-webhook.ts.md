---
source: src/modules/payments/controllers/post-payment-webhook.ts
generated_at: 2026-12-14T13:38:02.537422+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/controllers/post-payment-webhook.ts

## Purpose
Express controller for `POST /payments/webhook/:provider`, the endpoint where a payment provider reports what happened to a payment. It is the authority for payment outcomes. It checks the request's raw body and hands it to the payment service. It answers 204 for authentic deliveries, 400 for unverifiable or unreadable ones, and 404 for unknown providers.

## Key elements
- `postPaymentWebhook(request, response)`: the exported handler.
  - Rejects with 400 (`payments.webhook-unverified`) if `request.rawBody` is missing.
  - Otherwise calls `paymentService.receiveWebhook(provider, rawBody, headers)`. `provider` comes from `request.params.provider`.
  - Success returns 204 through `noContentResponse`.
  - Errors are mapped as described below.
- `sentNoBody(headers)`: a private helper. It is true when there is no `Transfer-Encoding` and `Content-Length` is absent or `'0'`. It separates a caller that sent nothing from a parser-ordering regression.

**Error mapping**

| Error | Response | Side effects |
|---|---|---|
| `WebhookProviderUnknownError` | 404 (`payments.webhook-not-configured`) | None |
| `WebhookRejected` with `signatureFailure` | 400 (`payments.webhook-unverified`) | Logs a warning with `error.message`. Calls `recordSecurityEvent` with `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE` and the reason. |
| `WebhookRejected` without `signatureFailure` (signed but unreadable) | 400 (`payments.webhook-unverified`) | Logs a warning with `error.message`. Increments `paymentWebhookDroppedTotal{reason:'unreadable'}`. |
| Anything else | 500 | Passed to `catchAs(response, 'postPaymentWebhook')`. |

## Relationships
- **Services (`src/modules/payments/services/index.ts`, `services/errors.ts`)**: the controller calls `paymentService.receiveWebhook`, which does the verification and applying. `WebhookProviderUnknownError` is thrown when no adapter is registered for the path name.
- **Providers (`src/modules/payments/providers/index.ts`)**: supplies `WebhookRejected`. Per the module doc, each adapter verifies its own signature, and the provider is resolved from the registry of installed adapters. The controller does not call `providers/webhook-signature.ts` directly.
- **Infrastructure HTTP**: `rejectResponse` and `noContentResponse` (`response.ts`) build responses. `catchAs` (`controller.ts`) handles unexpected errors. `callerContextOf` (`request.ts`) builds the context for the security event.
- **Observability and audit**: `recordSecurityEvent` (`observability/security-events.ts`) is used with `paymentsAuditActions` from `src/modules/payments/audit.ts`. `paymentWebhookDroppedTotal` comes from `src/modules/payments/metrics.ts`.
- **i18n and logging**: `t()` (`i18n/index.ts`) provides the error messages. `logger` (`adapters/logger.ts`) records warnings and errors.
- **Routes and tests**: `src/modules/payments/routes.ts` is a graph neighbour. Its wiring is not shown in this file. `src/modules/payments/tests/integration/webhook-no-body.test.ts` is also a neighbour, and its contents are not shown here.

## Notes
- **No session auth.** The caller is a machine, and the signature over the raw body is its authentication.
- **The raw body matters.** A signature covers exact bytes, so the handler never uses a re-serialised object. A `verify` hook on the JSON body parser keeps the buffer for this route only (see `src/app/security.ts`).
- **Missing buffer.** If a body was sent but no raw buffer exists, the handler logs an error that the parser ordering in `installSecurity` changed. A request with no body at all gets a plain 400 and no alarm. The error log is wrapped in Stryker disable comments.
- **Retries.**
  - Providers retry until they get a 2xx, so anything authentic returns 204, including events this module ignores.
  - The handler leaves genuine server faults as 500 so the provider retries.
  - Idempotency lives in the service, where effects are conditional writes.
- **Route choice.** The provider comes from the URL path and not from `NODE_PAYMENT_PROVIDER`. A provider that is no longer the default still delivers events for in-flight payments.
- **Rejection reason.** The warning log uses `error.message` as the reason, because the rejection can come from several causes: malformed header, timestamp outside tolerance, signature mismatch, or invalid event schema.
- **Alerting.** Only signature failures count as security events. Unreadable events are counted in a metric that staff alert on (`PaymentWebhookUnreadable`), because no sweep re-reads a missed dispute.
