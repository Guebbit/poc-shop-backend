---
source: src/modules/webhooks/metrics.ts
source_sha256: 9bbda2cee6a67255db5d83424120f7f72a5828f40e51d7cc7ce784a4c42371ec
context_sha256: 4f81b6284a686181d1e87516c5bee2678cda9748dc8eb1babdca97cd928c46e8
generated_at: 2026-12-14T14:53:17.881427+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/metrics.ts

## Purpose
Defines the webhooks module's domain Prometheus metrics and registers them on the shared `metricsRegistry`, so a single `/metrics` scrape includes them alongside the HTTP metrics. They live in the module rather than in `infrastructure` (see `src/modules/account/metrics.ts`). They back two fleet-wide alerts, `WebhookDeliveriesFailingEverywhere` and `WebhookRetriesStalled`. These are our-side-outage signals, separate from the per-subscription auto-disable event.

## Key elements
- `webhookDeliveryAttemptsTotal`: a `Counter` (`webhook_delivery_attempts_total`) labelled by `outcome` (success / failure). The success-to-failure ratio is what matters: `WebhookDeliveriesFailingEverywhere` fires on zero successes while failures keep coming.
- `webhookSubscriptionsAutoDisabledTotal`: an unlabelled `Counter` (`webhook_subscriptions_auto_disabled_total`). It counts subscriptions auto-disabled for sustained failure (`domain#shouldAutoDisable`).
- `_webhookDeliveriesOverdue`: a module-private `Gauge` (`webhook_deliveries_overdue`). It is computed at scrape time in `collect()`. It counts `pending` deliveries whose `nextAttemptAt` is more than 10 minutes in the past, via `webhookDeliveryRepository.count`. `WebhookRetriesStalled` fires when it stays nonzero and growing for 15 minutes, which means the retry sweep itself has stopped.
- `OVERDUE_THRESHOLD_MS`: a private constant equal to `10 * MINUTE_MS`.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, which all three metrics register on.
- `src/modules/webhooks/repository.ts`: supplies `webhookDeliveryRepository`, which the overdue gauge queries during each scrape.
- `src/domain-primitives/time.ts`: supplies `MINUTE_MS` for the overdue threshold.
- `src/modules/webhooks/services/attempt.ts`, `src/modules/webhooks/tests/integration/delivery.test.ts` and `src/modules/webhooks/tests/integration/sweep.test.ts` are graph neighbors, but this file doesn't import them. Presumably they use the exported counters or check the metrics, but that isn't visible here.

## Notes
- The overdue gauge issues a DB count on every `/metrics` scrape. It has no caching and no export, so nothing else can set it.
- The 10-minute threshold is hard-coded and repeated in the gauge's `help` text, so both must change together.
- Both counters are exported, so other code is responsible for incrementing them. This file only declares them.
