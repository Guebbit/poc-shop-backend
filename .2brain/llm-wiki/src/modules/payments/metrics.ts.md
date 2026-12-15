---
source: src/modules/payments/metrics.ts
source_sha256: 4fcaf525e6730370ddb1e81ad4b0a71f1755ac39dce1b88d487566ef0c826802
context_sha256: c4430c4ebcb4450b283d01d0642a9bfa450e6bad93358cbb2966f09ddab333a1
generated_at: 2026-12-15T06:25:27.059112+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/metrics.ts

## Purpose
Declares the Prometheus counters owned by the payments module and registers them on the shared `metricsRegistry`. They live in the module rather than in `infrastructure`. The file header points to `src/modules/account/metrics.ts` for the reasoning and for how the overview endpoint reads them without importing this file.

## Key elements
- `paymentConfirmTotal` (`payment_confirm_total`): counts payment confirmation attempts, labelled by `outcome`. The label is the point of the metric. A spike in declines at steady volume signals a card-fraud or provider incident, and a summed total would hide it.
- `paymentAmountMismatchTotal` (`payment_amount_mismatch_total`): counts payments the provider reported `succeeded` whose amount, currency or payment id differ from the frozen payment. It is labelled by `field`. Any increment calls for a reconciliation.
- `paymentWebhookDroppedTotal` (`payment_webhook_dropped_total`): counts signed provider webhooks the app refused because the adapter couldn't read the body or the result failed the contract schema. It is labelled by `reason`. Any increment means a reader is broken and a dispute or refund message was dropped.
- Zero-initialisation at module load:
  - `paymentAmountMismatchTotal` is incremented by 0 for `amount`, `currency` and `paymentId`.
  - `paymentWebhookDroppedTotal` is incremented by 0 for `reason: 'unreadable'`.
  - This makes the series exist from startup, so an `increase()` alert catches the first event after a restart.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: provides `metricsRegistry`, which every counter here registers on.
- `src/modules/payments/controllers/post-payment-confirm.ts` and `src/modules/payments/controllers/post-payment-webhook.ts`: neighbors in the dependency graph, apparently the consumers of these counters. The file itself doesn't show which counter each one increments.
- `src/modules/payments/tests/integration/settlement-mismatch.test.ts` and `src/modules/payments/tests/integration/webhook-dropped.test.ts`: integration tests that sit next to the mismatch and dropped-webhook counters. The file doesn't show what they assert.

## Notes
- Signature failures are not counted in `payment_webhook_dropped_total`. `security_events_total` owns them.
- The comments say the mismatch fields are the ones a settlement service compares.
- The zero-initialised label values are hardcoded. A new `field` value or a new drop `reason` won't exist as a series until it is first incremented, unless it is added to the initialisation.
- `paymentConfirmTotal` isn't zero-initialised.
