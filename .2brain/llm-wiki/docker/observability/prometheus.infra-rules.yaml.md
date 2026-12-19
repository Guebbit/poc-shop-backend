---
source: docker/observability/prometheus.infra-rules.yaml
source_sha256: b1f4da2a5a80c38e3c2523872f455fc59f9bade958c976a594399b42d67ccffc
context_sha256: 4b5b467e64eaa8497c253c331cc50cba3bdf5a550db8264593ef31accefad631
generated_at: 2026-12-19T10:29:34.605160+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.infra-rules.yaml

## Purpose
Prometheus alerting rules about the alerting pipeline itself and the host it runs on. They use only Prometheus, Alertmanager and node_exporter metrics, never app metrics. Because of that they load on every tier, with or without the app rules. Both compose files mount the file. Routing for these alerts is documented in `docs/operate/prometheus.md#alert-routing`.

## Key elements
**Group `alerting.rules`**
- `Watchdog`: `expr: vector(1)`, so it always fires, with severity `none`. Alertmanager pushes it to `ALERT_HEARTBEAT_URL` every minute. The external service raises the alarm when the pings stop. This is how a dead host, Prometheus, Alertmanager or network gets noticed.
- `AlertmanagerNotificationsFailing`: fires when `increase(alertmanager_notifications_failed_total[15m]) > 0`, summed by `integration`. Severity is `warning` and `for: 0m`. It is routed to the *other* channel (a failing email goes to the webhook, and the reverse), as set in `alertmanager.config.template.yaml`.
- `PrometheusRuleEvaluationFailures`: fires when `increase(prometheus_rule_evaluation_failures_total[15m]) > 0`, summed by `rule_group`. Severity is `warning` and `for: 0m`. It catches runtime evaluation errors that the static `promtool check rules` in CI cannot see.

**Group `host.rules`**
- `DiskAlmostFull`: severity `warning`, `for: 30m`. It fires on either of two conditions. The first is under 10% available space (`node_filesystem_avail_bytes / node_filesystem_size_bytes`). The second is `predict_linear` over the last 6h projecting available bytes below 0 within 24h. Filesystem types `tmpfs`, `ramfs`, `squashfs` and `overlay` are excluded.

## Relationships
- `prometheus.config.yaml` and `prometheus.production.config.yaml` are the Prometheus configs. The header says both compose files mount this rules file, so it applies on every tier. The file does not name which config loads it.
- `prometheus.infra-rules.test.yaml` is the companion test file for these rules. The file itself does not mention it.

## Notes
- `Watchdog` is meant to fire all the time. A dead pipeline cannot report itself, so the absence of its heartbeat is the signal.
- `Watchdog` is the only rule that cannot see a failed send. `AlertmanagerNotificationsFailing` covers that case, because the Watchdog's path uses a different receiver.
- Combining the percentage and trend conditions in one `DiskAlmostFull` expression avoids double-alarming. The trend can warn days before the percentage threshold does.
- `for: 30m` on `DiskAlmostFull` is there to ride out temporary space use such as compaction or backups.
