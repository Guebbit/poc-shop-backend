---
source: docker/observability/prometheus.production.config.yaml
source_sha256: 2093c7ae446cb50c3106deae1933ad65cc8c8298f097f9e3444c9f4764f30e16
context_sha256: 440df764ee803cca6f51dba0241c1491705052c8154bebde5007ddf9f291b755
generated_at: 2026-12-15T05:51:42.519144+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.production.config.yaml

## Purpose
Prometheus configuration for the production `monitoring` profile. It covers the host layer (node_exporter, Prometheus itself, Alertmanager) and loads the alert rules mounted under `/etc/prometheus/rules`. It is separate from the dev config because dev has no node_exporter to scrape.

## Key elements
- **`global`**: `scrape_interval` and `evaluation_interval` are both 15s.
- **`rule_files`**: loads `/etc/prometheus/rules/*.yml`. `compose.production.yaml` mounts these files.
- **`alerting`**: sends alerts to Alertmanager at `alertmanager:9093` (static target).
- **`scrape_config_files`**: includes `/etc/prometheus/scrape.d/*.yml`. A compose file mounts extra scrape jobs there (the app's, on core and the shop). If no file is mounted, no job is added.
- **`scrape_configs`** (static targets):
  - `node`: `node-exporter:9100`, for host disk metrics (filesystem only).
  - `prometheus`: `localhost:9090`, which scrapes Prometheus itself.
  - `alertmanager`: `alertmanager:9093`.

## Relationships
- **`prometheus.app-scrape.production.yaml`**: the app scrape jobs are not defined in this file. The `scrape_config_files` glob picks up extra scrape job files that a compose file mounts, and this sibling file is presumably one of them.
- **`loki.config.yaml`**: nothing in this file references it. It is a sibling config in the same observability directory.

## Notes
- The `prometheus` and `alertmanager` jobs exist so that failures in either one can be detected. Nothing else would notice them misbehaving. The file's comments say alert rules read these jobs' metrics (failed notifications, rule evaluation errors).
- Hostnames (`node-exporter`, `alertmanager`) are compose service names. They only resolve inside the compose network.
