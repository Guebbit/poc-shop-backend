---
source: docker/observability/prometheus.infra-rules.yaml
source_sha256: b1f4da2a5a80c38e3c2523872f455fc59f9bade958c976a594399b42d67ccffc
context_sha256: 89bf4492b16ff8ec5822096fe07f5ce70547fc7a79c19d2d3f0db07add6768cd
generated_at: 2026-12-14T09:55:17.645559+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.infra-rules.yaml

## Purpose
Prometheus alerting rules about the alerting pipeline itself and the host it runs on. They use only Prometheus's, Alertmanager's and node_exporter's own metrics, never the app's, so they load on every tier, with or without the app rules. The file is mounted by both compose files. Alert routing is documented in `docs/operate/prometheus.md#alert-routing`.

## Key elements
**Group `alerting.rules`**
- `Watchdog`: `expr: vector(1)`, so it always fires, on purpose. Severity is `none`. Alertmanager pushes it to `ALERT_HEARTBEAT_URL` every minute, and the service on the other end raises the alarm when the pings stop. This is how a dead host, Prometheus, Alertmanager or network gets noticed, since a dead pipeline cannot report itself.
- `AlertmanagerNotificationsFailing`: fires when `increase(alertmanager_notifications_failed_total[15m]) > 0`, summed by `integration`. Severity is `warning` and `for: 0m`.
- `PrometheusRuleEvaluationFailures`: fires when `increase(prometheus_rule_evaluation_failures_total[15m]) > 0`, summed by `rule_group`. Severity is `warning` and `for: 0m`. It catches runtime failures that the static `promtool check rules` in CI cannot see, such as a bad join or a series that changed shape.

**Group `host.rules`**
- `DiskAlmostFull`: a single rule with two conditions joined by `or`.
  - Available space under 10 % of the filesystem size.
  - `predict_linear` over the last 6 hours says available space goes below 0 within 24 hours.
  - Both exclude `fstype` values `tmpfs|ramfs|squashfs|overlay`.
  - `for: 30m`, severity `warning`. The `for` rides out a compaction or backup that temporarily borrows space.

## Relationships
- `prometheus.config.yaml` is the neighbor config. The rules file is mounted by both compose files, and this file is presumably loaded from it as a rule file.
- `prometheus.infra-rules.test.yaml` is the companion rule test file for these alerts.

## Notes
- `Watchdog` firing constantly is intended. The alarm comes from its absence, not its presence.
- `AlertmanagerNotificationsFailing` is routed to the other channel (see `alertmanager.config.template.yaml`). A failing email goes to the webhook and a failing webhook goes to email, so it is never sent to the broken receiver. The Watchdog cannot detect this failure because its path is a different receiver.
- Merging the two `DiskAlmostFull` conditions into one rule avoids double alarms on the same disk.
