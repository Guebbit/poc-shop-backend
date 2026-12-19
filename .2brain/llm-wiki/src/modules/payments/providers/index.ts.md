---
source: src/modules/payments/providers/index.ts
source_sha256: f4c4bfc77362e4d55e1180b86b9ed42325d6340744fa85ecbcac7d5971800178
context_sha256: 678742c7ab32bfe61fa9fcbda7115dc73002bb2374a14cb3edee7e9139a0a9ca
generated_at: 2026-12-19T11:55:29.153521+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/index.ts

## Purpose
Defines the payment provider port: the interface a real PSP (payment service provider) adapter implements, plus the types that cross that seam. The active implementation is chosen by deployment (`NODE_PAYMENT_PROVIDER`), not by code path. The boilerplate ships no real provider. The `fake` used in dev, demo and tests is a double under `scenarios/support/doubles/`, registered before the app loads. The shape reflects what PSPs impose: the card never reaches this server, an intent is prepared before any charge, and the authoritative result arrives asynchronously by webhook.

## Key elements
- **Re-exports**
  - `PaymentInFlightError` and `PaymentProviderError` come from `./errors`.
  - `signWebhookPayload`, `verifyWebhookSignature`, `WEBHOOK_SIGNATURE_HEADER` and `WebhookRejected` come from `./webhook-signature`.
- **`ProviderPaymentStatus`**: `'open' | 'requires_action' | 'processing' | 'succeeded' | 'declined'`. `open` is an intent nobody has attempted yet, so settlement writes nothing for it.
- **`ProviderPaymentState`**: a provider's view of one intent. It has `status`, and optionally `cardLast4`, `amountReceived`, `currency` and `paymentId`. A `succeeded` without `amountReceived` is treated as a mismatch.
- **`PreparedPayment`**: `providerRef` (persisted as the webhook lookup key) and an optional `clientSecret`. The secret goes to the browser and must never be persisted, logged or audited.
- **`RefundedByProvider`**: `refundRef` and a status of `pending` or `succeeded`.
- **`ProviderRefundState`**: a refund's own status (`pending`, `succeeded` or `failed`), an optional `failureReason` (`RefundFailureReason`) and an optional echoed `refundId`.
- **`ProviderRefund`**: extends `ProviderRefundState` with `refundRef`, `amount`, `currency` and `createdAt`. It is used for refunds the app did not create.
- **`ProviderDisputeState`**: an alias of `DisputeReport`. Writes are conditional on `observedAt` being newer, so out-of-order deliveries are harmless.
- **`ProviderWebhookEvent`**: a normalised, deliberately thin delivery. It carries `id`, optional `providerRef`, optional `refundRef` and an optional `dispute`. Only a dispute carries its own state.
- **`PaymentProvider`**: the interface an adapter implements. Its members are:
  - `name`
  - `prepare(charge, metadata, existingProviderRef?)`: idempotent on `metadata.paymentId`, and resumes an existing intent.
  - `confirm(providerRef, paymentMethodRef)`: at most one successful charge per `providerRef`.
  - `retrieve(providerRef)`: reads the authoritative state back.
  - A refund method taking an idempotency key, a `refundId` stamp and a `createdAt`, finished later via `retrieveRefund`. Its full signature is not visible in the portion of the file shown.
  - `parseWebhook`, which must verify the provider's signature over the raw body. Its signature is not visible either.
- **Imports**: `requireProvider`, `defineProbe`, `paymentsConfig`, `paymentProviderRegistry`, `IncomingHttpHeaders`, `DisputeReport` and `RefundFailureReason`. The remainder of the file is not shown, so how these are used is not described here.

## Relationships
- Imports `requireProvider` from `src/infrastructure/runtime/provider-registry.ts` and `defineProbe` from `src/infrastructure/config/define.ts`.
- Imports `paymentsConfig` from `../config` (`src/modules/payments/config.ts`) and `paymentProviderRegistry` from `./registry`.
- Re-exports from `./errors` and `./webhook-signature`.
- `scenarios/support/doubles/payments/fake.ts` and `register.ts` hold the fake provider and its registration. It is registered before the app loads, so it is the implementation used in dev, demo and tests.
- The refund and webhook controllers (`post-payment-refund*.ts`, `post-payment-webhook.ts`), `module.ts`, and the domain files `display-status.ts` and `dispute-end.ts` are graph neighbors. They presumably consume these types and the provider. The visible part of the file doesn't confirm the details.

## Notes
- A real adapter must verify webhook signatures itself and must not trust payment status reported by the browser. The `fake` never leaves the process, so forgery and replay look like "no surface" in dev and tests.
- Money duties:
  - A retry must never move money twice.
  - `confirm` makes at most one successful charge per `providerRef`.
  - `refund` sends the idempotency key and stamps `refundId`.
  - Past the provider's key window, the adapter adopts the refund carrying `refundId`.
- Adapters must time out requests well under the idempotency ledger's five-minute lease (`IN_FLIGHT_LEASE_MS`).
- Webhook events are thin on purpose: `settlement.ts` re-reads state with `retrieve` or `retrieveRefund` rather than trusting the delivery body. Disputes are the exception.
- Amounts are decimal strings in the stated currency (ISO-4217, upper case). Adapters convert minor units.
- `paymentMethodRef` is an opaque provider handle such as `pm_…`, never a card number.
- Related doc: `docs/modules/payments-provider-port.md`.
