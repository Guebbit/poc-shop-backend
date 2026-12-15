---
source: src/modules/webhooks/alerts.test.yaml
source_sha256: 3f9c64283c563bf1a1685893edcc2d3dcb436a64105bac402e70781522c2e163
context_sha256: cb29bbdf6ac1a299a9bb9627f2aca3affdf450e9b88c38a831e71f9661cee451
generated_at: 2026-12-14T14:49:17.324328+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/alerts.test.yaml

## Purpose
Promtool-style unit test cases for the webhook alert rules defined in `src/modules/webhooks/alerts.yaml`. The file holds cases only. `npm run regenerate` joins it into `docker/observability/prometheus.alert-rules.test.yaml`, and the root file supplies `rule_files` and the evaluation interval.

## Key elements
- **`WebhookDeliveriesFailingEverywhere`, firing case:** a series `webhook_delivery_attempts_total{outcome="failure"}` grows `0+5x40` at a 1m interval. At 35m, the test expects one `critical` alert. Its summary is "Every webhook delivery attempt is failing", and its description describes a platform-side outage (egress, DNS, signing) rather than a single endpoint.
- **`WebhookDeliveriesFailingEverywhere`, silent case:** the same failure series plus an `outcome="success"` series with identical growth. At 35m, no alerts are expected (`exp_alerts: []`).
- **`WebhookRetriesStalled`, firing case:** `webhook_deliveries_overdue` holds at `3x30`. At 20m, the test expects one `warning` alert. Its summary is "Webhook retries are not being swept", and its description says the value has stayed above zero for 15 minutes and the retry sweep cron may not be running.
- **Trailing comment:** it describes a frequent sweep that declares 1800: quiet inside 30 minutes, stale past it, with the nightly rule leaving it alone. No case follows it in this file.

## Relationships
- Tests the rules in `src/modules/webhooks/alerts.yaml`. The alert names, severities, summaries and descriptions asserted here need to match that file.

## Notes
- Edit this file, not the generated `docker/observability/prometheus.alert-rules.test.yaml`. Regeneration rebuilds that file from the module cases.
- Don't add `rule_files` or a global interval here. The root owns them, although each case still sets its own `interval: 1m`.
- The descriptions use `\u2014` escapes for em dashes inside double-quoted YAML strings.
