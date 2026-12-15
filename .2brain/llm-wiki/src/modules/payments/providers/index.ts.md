---
source: src/modules/payments/providers/index.ts
source_sha256: 1ca6bd288625d27515361d490add19bf2bf9b6e89eae8eba631ccc618fcd4c73
context_sha256: 678742c7ab32bfe61fa9fcbda7115dc73002bb2374a14cb3edee7e9139a0a9ca
generated_at: 2026-12-14T13:40:54.759437+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/index.ts

## Purpose
This file defines the payment provider port. It is the interface a real payment service provider (PSP) plugs into. The active implementation is chosen at deployment time through `NODE_PAYMENT_PROVIDER`, not in code. The boilerplate ships no provider, so production has no card payments until a project adds one file and one `registerPaymentProvider` call. The `fake` used in dev, demo and tests is a double under `scenarios/support/doubles/`, registered before the app loads. The port assumes the shape every PSP imposes. The card never reaches this server, an intent is prepared before anything is charged, and the authoritative result arrives asynchronously by webhook.

## Key elements
- **`PaymentProvider`** is the interface an implementation must satisfy. It has a `name` (persisted on each payment document) and these methods:
  - `prepare(charge, metadata, existingProviderRef?)` opens an intent for an amount already frozen. It is idempotent on `metadata.paymentId` and resumes an existing intent when given its reference.
  - `confirm(providerRef, paymentMethodRef)` attaches a tokenised payment method and asks the provider to take the money. It must never charge twice per `providerRef`, and a decline is returned as an answer rather than thrown.
  - `retrieve(providerRef)` reads the authoritative state back, for reconciliation and for the browser's "challenge finished" call.
  - `refund(...)` returns all or part of a succeeded charge. It takes an idempotency key of the form `refund:{paymentId}:{refundId}`.
  - Further members are not visible in the portion of the file I was given.
- **Data types:**
  - `ProviderPaymentStatus` is one of `open`, `requires_action`, `processing`, `succeeded` or `declined`.
  - `ProviderPaymentState` holds `status`, `cardLast4`, `amountReceived`, `currency` and the echoed `paymentId`.
  - `PreparedPayment` holds the `providerRef` and an optional `clientSecret`.
  - `RefundedByProvider` holds `refundRef` and a status of `pending` or `succeeded`.
  - `ProviderRefundState` holds a status of `pending`, `succeeded` or `failed`, plus `failureReason` and `refundId`.
  - `ProviderRefund` extends `ProviderRefundState` with `refundRef`, `amount`, `currency` and `createdAt`.
  - `ProviderDisputeState` is an alias of `DisputeReport`.
  - `ProviderWebhookEvent` is a thin, normalised webhook delivery with `id`, `providerRef?`, `refundRef?` and `dispute?`.
- **Re-exports:**
  - `PaymentInFlightError` and `PaymentProviderError` come from `./errors`.
  - `signWebhookPayload`, `verifyWebhookSignature`, `WEBHOOK_SIGNATURE_HEADER` and `WebhookRejected` come from `./webhook-signature`.
- **Imports:** The file imports `requireProvider`, `defineProbe`, `paymentsConfig` and `paymentProviderRegistry`. The visible part does not show how they are used.

## Relationships
- `./errors` and `./webhook-signature` are re-exported from here, so consumers can import everything from this one entry point.
- `./registry` supplies `paymentProviderRegistry`. `@infrastructure/runtime/provider-registry` supplies `requireProvider`. `@infrastructure/config/define` supplies `defineProbe`. `../config` supplies `paymentsConfig`. All four are imported here.
- `scenarios/support/doubles/payments/fake.ts` and `register.ts` are the fake provider double and its registration. They are the dev, demo and test implementation described in the header comment.
- The refund, refund-cancel, refund-settle and webhook controllers, `src/modules/payments/domain/display-status.ts`, `src/modules/payments/domain/dispute-end.ts` and `module.ts` sit in the same graph neighborhood. They are presumably consumers of these types and of the provider. The visible part does not show the exact interactions.

## Notes
- **Thin webhooks.** A delivery names an intent and nothing about the outcome. The body is never trusted for the result, and `settlement.ts` re-reads state via `retrieve`, because delivery order is not guaranteed. The exception is a dispute event, which carries its own state, ordered by `observedAt`.
- **Verification duties.** A real provider's `parseWebhook` must verify the provider's signature over the raw body and must not trust payment status reported by the browser. The fake never leaves the process, so forgery and replay are not a concern in dev and tests.
- **Money safety.** A retry must never move money twice. `refund` sends the idempotency key and stamps `refundId` on the provider's refund. Past the provider's key window, it adopts the existing refund that carries `refundId`.
- **Timeouts.** Adapters must time out well under the idempotency ledger's five-minute lease (`IN_FLIGHT_LEASE_MS`). They must also stay inside the refund sweep's 10-minute lease.
- **Secrets and PCI.**
  - `clientSecret` is never persisted, logged or audited.
  - `paymentMethodRef` is an opaque handle (`pm_…`), never a card number.
  - `cardLast4` comes from the provider.
- **Amounts.** Amounts are decimal strings in the stated currency (ISO-4217, upper case). Adapters convert minor units. A `succeeded` state without `amountReceived` is treated as a mismatch.
- **Docs.** See `docs/modules/payments-provider-port.md` and `docs/modules/payments.md`.
