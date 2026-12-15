---
source: src/modules/payments/controllers/post-payment-webhook.ts
source_sha256: d4cd6532d65091f3d10ff540e539b2c4fba64355a5fd5d7283a4321439f17e3f
context_sha256: f142ef8eb389264b84e493ecdec30ae8cd4e2e8351e0bb66d913482d0f63846a
generated_at: 2026-12-15T06:25:03.845959+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/controllers/post-payment-webhook.ts

## Purpose
Express controller for `POST /payments/webhook/:provider`, the endpoint where a payment provider reports what happened to a payment. It authenticates the caller by the signature over the raw body, not by session. It hands the raw body to the payment service and maps the outcome to an HTTP status the provider will accept.

## Key elements
- **`postPaymentWebhook(request, response)`** is the exported handler.
  - It reads `rawBody` and `headers` from the request. If there is no raw body, it responds 400 with `payments.webhook-unverified`.
  - Otherwise it calls `paymentService.receiveWebhook(provider, rawBody, headers)`. The provider comes from `request.params.provider`.
  - Success returns 204 through `noContentResponse`.
  - Failures are handled as follows:
    - `WebhookProviderUnknownError` returns 404 (`payments.webhook-not-configured`).
    - `WebhookRejected` returns 400 (`payments.webhook-unverified`), after the logging and metrics described below.
    - Any other error goes to `catchAs(response, 'postPaymentWebhook')`, which produces a 500.
- **`sentNoBody(headers)`** is a private helper. It is true when there is no `Transfer-Encoding` and `Content-Length` is absent or `'0'`.

## Relationships
- **Services:** `src/modules/payments/services/index.ts` provides the payment service (used for `receiveWebhook`) and `WebhookProviderUnknownError`. `src/modules/payments/services/errors.ts` is the neighboring file in that area.
- **Providers:** `WebhookRejected` is imported from `src/modules/payments/providers/index.ts`. Its `message` and `signatureFailure` fields drive the response branch. Signature verification itself happens in the adapters (`src/modules/payments/providers/webhook-signature.ts` sits in that area), not in this controller.
- **Security events and audit:** a signature failure calls `recordSecurityEvent` with `callerContextOf(request)`, the `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE` action from `paymentsAuditActions`, and `{ reason }`. These come from `src/infrastructure/observability/security-events.ts`, `src/infrastructure/http/request.ts` and `src/modules/payments/audit.ts`.
- **Metrics:** a signed but unreadable event increments `paymentWebhookDroppedTotal` with `reason: 'unreadable'`, from `src/modules/payments/metrics.ts`.
- **HTTP helpers:** `src/infrastructure/http/response.ts` supplies `noContentResponse` and `rejectResponse`. `src/infrastructure/http/controller.ts` supplies `catchAs`.
- **i18n and logging:** `t()` from `src/infrastructure/i18n/index.ts` produces the error messages (`src/infrastructure/i18n/context.ts` is a neighbor in that area). `src/infrastructure/adapters/logger.ts` is used for the warning and error log lines.
- **Wiring and tests:** `src/modules/payments/routes.ts` presumably mounts the handler, though the file does not show this. `src/modules/payments/tests/integration/webhook-no-body.test.ts` is the related integration test for the no-body case.

## Notes
- **No session auth.** The signature over the raw body is the only authentication. Adding another check would break deliveries.
- **Raw bytes only.** The buffer is kept by the JSON body parser's `verify` hook for this route alone (see `src/app/security.ts`). If a body was sent but no buffer exists, the parser ordering in `installSecurity` has changed, so the controller logs an error. An empty request gets a plain 400 with no alarm.
- **Status code policy.** Authentic events get 204, including ones the module ignores, because a non-2xx makes the provider retry harder. Unverifiable or unreadable bodies get 400. Real faults are left to become 500 so the provider retries.
- **Idempotency** is the service's job. Effects are conditional writes, so redelivered events settle nothing twice.
- **Provider resolution** uses the adapter registry and the name in the path, not `NODE_PAYMENT_PROVIDER`. A provider that is no longer the default can still deliver events for in-flight payments. An unknown name returns 404.
- **Two kinds of `WebhookRejected`.** Signature failures are treated as attacks, and a security event is recorded. Other rejections are logged as warnings and counted as dropped (`unreadable`), which feeds the `PaymentWebhookUnreadable` alert. The warning log uses `error.message` as the reason.
- Stryker mutation-testing is disabled around some of the logging calls.
