---
source: src/modules/payments/providers/index.ts
source_sha256: f4c4bfc77362e4d55e1180b86b9ed42325d6340744fa85ecbcac7d5971800178
context_sha256: 6fd6e868f86e1a314cd199e05a2c01697441c56d3bee6d300a37b83b59d9b38c
generated_at: 2026-12-15T06:26:05.929722+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/index.ts

## Purpose
Defines the payment provider port: the interface and types a real PSP adapter implements. The active provider is chosen by deployment (`NODE_PAYMENT_PROVIDER`), not by a code path. The boilerplate ships no provider, so production has no card payments until a live project adds one file and one `registerPaymentProvider` call. The `fake` used in dev, demo and tests is a double under `scenarios/support/doubles/`, registered before the app loads.

## Key elements
- **`PaymentProvider`**: the interface an implementation must provide.
  - `name` is persisted on each payment document.
  - `prepare` opens an intent for an already-frozen amount. It is idempotent on `metadata.paymentId` and resumes an `existingProviderRef`.
  - `confirm` attaches a tokenised payment method (`pm_…`, never a card number). It must charge at most once per `providerRef`.
  - `retrieve` reads the authoritative state back.
  - `refund` is idempotent via an idempotency key and a `refundId` stamped on the provider's refund. Past the provider's key window, the adapter adopts the existing refund instead of creating one.
  - Further members are not visible in the part of the file shown to me. The doc comments also mention `retrieveRefund` and `parseWebhook`.
- **`ProviderPaymentStatus`**: `'open' | 'requires_action' | 'processing' | 'succeeded' | 'declined'`.
- **`ProviderPaymentState`**: status, plus optional `cardLast4`, `amountReceived`, `currency` and `paymentId` (echoed from the provider).
- **`PreparedPayment`**: `providerRef` (persisted) and `clientSecret` (for the browser only).
- **`RefundedByProvider`**: `refundRef` and a status of `pending` or `succeeded`.
- **`ProviderRefundState`**: a refund's own status (`pending`, `succeeded` or `failed`), with an optional `failureReason` and `refundId`.
- **`ProviderRefund`**: extends `ProviderRefundState` with `refundRef`, `amount`, `currency` and `createdAt`. It is used to record refunds made outside the application.
- **`ProviderDisputeState`**: an alias of `DisputeReport`.
- **`ProviderWebhookEvent`**: a normalised, thin delivery. It has `id`, optional `providerRef` and `refundRef`, and an optional `dispute` that carries its own state.
- **Re-exports**:
  - `PaymentInFlightError` and `PaymentProviderError` from `./errors`.
  - `signWebhookPayload`, `verifyWebhookSignature`, `WEBHOOK_SIGNATURE_HEADER` and `WebhookRejected` from `./webhook-signature`.
- The file also imports `requireProvider`, `defineProbe`, `paymentsConfig` and `paymentProviderRegistry`. How they are used is in the part of the file not shown to me.

## Relationships
- **`src/modules/payments/providers/registry.ts`**: `paymentProviderRegistry` is imported here.
- **`scenarios/support/doubles/payments/fake.ts` and `register.ts`**: the fake provider double and its registration, which the header says happens before the app loads. The double fills the port that this file defines.
- **`src/modules/payments/controllers/post-payment-webhook.ts`**, **`src/modules/payments/controllers/post-payment-refund.ts`**, **`post-payment-refund-cancel.ts`** and **`post-payment-refund-settle.ts`** (all under `src/modules/payments/controllers/`), the **`src/modules/payments/services/*`** files (`intent`, `deadline`, `disputes`, `external-refunds`, `list`), the **`src/modules/payments/domain/*`** files (`display-status`, `dispute-end`) and **`src/modules/payments/module.ts`**: neighbours in the dependency graph. They are presumably the consumers of this port's types and provider. The shown content doesn't spell out how each one uses it.

## Notes
- **Thin webhooks**: a delivery names an intent and nothing about the outcome. The body is never trusted, and settlement re-reads state with `retrieve` because providers don't guarantee delivery order. Disputes are the exception. They carry their own state and are ordered by `observedAt`, so conditional writes make out-of-order delivery harmless.
- **Real adapters must defend the webhook**: `parseWebhook` must verify the provider's signature over the raw body, and the browser's reported status must never be trusted.
- **Money must not move twice on a retry**: this covers `confirm` and `refund`.
- **Timeouts**: adapters must time out well under the idempotency ledger's five-minute lease (`IN_FLIGHT_LEASE_MS`). A call that runs past the lease makes a retry of a do-not-retry write read as a false "outcome unknown".
- **`clientSecret`**: never persist, log or audit it.
- **Amounts**: they are decimal strings. The adapter converts its minor units, and currencies are ISO-4217 upper case.
- **Settlement for `succeeded`**: a `succeeded` without `amountReceived` is treated as a mismatch.
- **`open` status**: settlement writes nothing for it.
- **Further reading**: the header points to `docs/modules/payments-provider-port.md` and `docs/modules/payments.md#the-payment-provider`.
