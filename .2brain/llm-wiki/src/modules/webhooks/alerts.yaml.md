---
source: src/modules/webhooks/alerts.yaml
source_sha256: d0a8caabb8840c04a1f8de2856cc45d52dc61a8ab5d8d2d78faf6644bcb7722e
context_sha256: 22ae8e5e2febc407a8d71637f533d7a11ac065d017f33cc454d040583db4dd9f
generated_at: 2026-12-14T14:49:27.247175+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/alerts.yaml

## Purpose
Defines the Prometheus alert rules owned by the webhooks module. `npm run regenerate` joins this file into `docker/observability/prometheus.alert-rules.yaml`. It contains rules only. The header and any other groups belong to the root file.

## Key elements
- **Group `webhooks.rules`**: the single rule group in this file.
- **`WebhookDeliveriesFailingEverywhere`** (severity `critical`, `for: 0m`): fires when no `webhook_delivery_attempts_total{outcome="success"}` has been recorded in 30 minutes and more than 10 `outcome="failure"` attempts have landed in the same window.
  - Each side is summed to a single value before the `and`, because the `outcome` label differs between them. An `and` on the raw series never matched.
  - `or vector(0)` handles a success series that never existed.
  - It signals a platform-side problem (egress, DNS, signing), not one subscriber's endpoint.
- **`WebhookRetriesStalled`** (severity `warning`, `for: 15m`): fires when `webhook_deliveries_overdue > 0` for 15 minutes. It means the `sweep:webhook-retries` cron (every minute) has probably stopped running.

## Relationships
- **`alerts.test.yaml`**: sibling test file for these alerts. Its contents are not visible here.
- **`module.yaml`**: sibling module file. It is not referenced from inside this file, so the exact link between them is not visible here.

## Notes
- A failed delivery never parks. It reschedules on its own row and the sweep republishes it, so `QueueJobsParked` never fires for this queue. `WebhookDeliveriesFailingEverywhere` is the alert that surfaces this failure mode.
- Per-endpoint failures intentionally raise no alert.
- The comments say this file is joined into the generated `docker/observability/prometheus.alert-rules.yaml` by `npm run regenerate`, so edit this file rather than the generated one.
