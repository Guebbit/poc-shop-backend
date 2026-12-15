---
source: docker/observability/prometheus.production.config.yaml
generated_at: 2026-12-14T09:55:27.077850+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.production.config.yaml

## Purpose
Prometheus configuration for the production `monitoring` profile. It covers the host layer (node_exporter, Prometheus itself, Alertmanager) and loads the alert rules mounted under `/etc/prometheus/rules`. It exists as a second file because the dev config has no node_exporter to scrape.

## Key elements
- **`global`**: `scrape_interval` and `evaluation_interval` are both 15s.
- **`rule_files`**: loads `/etc/prometheus/rules/*.yml`, which `compose.production.yaml` mounts.
- **`alerting`**: sends alerts to Alertmanager at `alertmanager:9093`.
- **`scrape_config_files`**: pulls in extra scrape jobs from `/etc/prometheus/scrape.d/*.yml`. Compose files mount these (the app's jobs, on core and the shop). If no file is mounted there, no job is added.
- **`scrape_configs`** (static jobs):
  - `node`: `node-exporter:9100`, host disk metrics (filesystem only).
  - `prometheus`: `localhost:9090`, self-scrape.
  - `alertmanager`: `alertmanager:9093`.

## Relationships
- `prometheus.app-scrape.production.yaml` is most likely one of the app scrape files that a compose file mounts into the `scrape.d` directory. The `scrape_config_files` glob is what loads it. This config does not name it.
- `loki.config.yaml` is not referenced in this file. It sits in the same observability directory and sits alongside this config in the monitoring stack, but no direct interaction is visible here.

## Notes
- The `prometheus` and `alertmanager` jobs exist so the `alerting.rules` in `prometheus.infra-rules.yaml` can read their metrics (failed notifications, rule evaluation errors). Otherwise nothing would notice either one misbehaving.
- Targets use compose service names (`node-exporter`, `alertmanager`), so they resolve only on the compose network.
