---
source: src/modules/payments/metrics.ts
source_sha256: 01345c8f23e4bc49fb891d5d760081b41c421c623f042cfa2560980b0f24364d
context_sha256: 9a471780029005700604902d6b16515ddb4b298866b80da4e7e553fb99939fdb
generated_at: 2026-12-19T11:53:57.944996+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/metrics.ts

## Purpose
Declares the Prometheus metrics the payments module owns and registers them on the shared `metricsRegistry`. They live here, not in `infrastructure`, following the convention explained in `src/modules/account/metrics.ts`. Most are alerting counters, where any increment means something needs human attention.

## Key elements
- `paymentConfirmTotal` — Counter labelled `outcome`. It counts confirm attempts. It is labelled because the ratio between outcomes is the signal.
- `paymentAmountMismatchTotal` — Counter labelled `field`. It counts provider-reported successes whose amount, currency or payment id differ from the frozen payment. It is pre-initialised to 0 for `amount`, `currency` and `paymentId`.
- `paymentWebhookDroppedTotal` — Counter labelled `reason`. It counts signed webhooks the app refused because the adapter couldn't read the body or the result failed the contract schema. It is pre-initialised with `reason: 'unreadable'`.
- `paymentUnknownSucceededTotal` — Unlabelled counter. It counts signed `succeeded` webhooks for an intent with no payment in this app, meaning money with no order. Each one needs a manual refund in the provider's dashboard.
- `STUCK_IN_FLIGHT_MS` — Private constant, 1 hour.
- `_paymentsStuckInFlight` — Private Gauge `payments_stuck_in_flight`. Its `collect()` runs at scrape time and sets the value from `paymentRepository.countStaleInFlight(now - STUCK_IN_FLIGHT_MS)`.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts` provides `metricsRegistry`, which every metric registers on.
- `src/modules/payments/repository.ts` provides `paymentRepository`, whose `countStaleInFlight` method the stuck-in-flight gauge calls on each scrape.
- `src/modules/payments/services/settlement.ts` compares the fields (amount, currency, payment id) that `paymentAmountMismatchTotal` is labelled by.
- The integration tests `settlement-mismatch.test.ts`, `webhook-dropped.test.ts` and `webhook-unknown-paid.test.ts` correspond to the mismatch, dropped-webhook and unknown-succeeded counters.
- `post-payment-confirm.ts` and `post-payment-webhook.ts` are the controllers for confirm and webhook handling. They are the likely places the counters are incremented, but this file doesn't show it.

## Notes
- The counters are initialised with `inc(..., 0)` so `increase()` alerts see the first event after a restart. See the Prometheus "avoid missing metrics" practice linked in the file.
- Signature failures are deliberately not counted in `payment_webhook_dropped_total`. `security_events_total` owns them.
- The stuck-in-flight gauge reads from Mongo at scrape time because the settlement sweep runs as a one-shot job in the `cron` container, which Prometheus never scrapes.
- Stuck rows stay at the head of the sweep's batch, so enough of them would block it. The 1-hour threshold is chosen because the stock hold cancels normal checkouts within 15 minutes and the 5-minute sweep rewrites any row it settles.
- `_paymentsStuckInFlight` is not exported. It takes effect only through registration at import time.
- Further background is in `docs/modules/payments-settlement.md`.
