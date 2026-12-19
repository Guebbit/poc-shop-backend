---
source: docker/observability/prometheus.production.config.yaml
source_sha256: 2093c7ae446cb50c3106deae1933ad65cc8c8298f097f9e3444c9f4764f30e16
context_sha256: e8160074bfcbb61ddab6ab558788c3733730ce2657e7116a6e3684dfebad77ed
generated_at: 2026-12-19T10:29:44.128681+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.production.config.yaml

## Purpose
Prometheus configuration for the production `monitoring` profile. It covers the host layer (node_exporter, Prometheus itself, Alertmanager) and loads the alert rules mounted under `/etc/prometheus/rules`. It is separate from the dev config because dev has no node_exporter to scrape.

## Key elements
- **`global`**: `scrape_interval` and `evaluation_interval` are both 15s.
- **`rule_files`**: loads `/etc/prometheus/rules/*.yml`. `compose.production.yaml` mounts these files.
- **`alerting`**: sends alerts to Alertmanager at `alertmanager:9093` (static target).
- **`scrape_config_files`**: loads `/etc/prometheus/scrape.d/*.yml`. A compose file mounts these extra jobs, which are the app's jobs on core and the shop. If no file is mounted there, no jobs are added.
- **`scrape_configs`** (static jobs):
  - `node`: `node-exporter:9100`, used for host disk metrics. The file's comment says filesystem only.
  - `prometheus`: `localhost:9090`, Prometheus scraping itself.
  - `alertmanager`: `alertmanager:9093`.

## Relationships
- **`prometheus.infra-rules.yaml`**: the rules in this file read the `prometheus` and `alertmanager` jobs defined here. They cover failed notifications and rule evaluation errors. The file's comment says nothing else would notice either service misbehaving.
- **`prometheus.app-scrape.production.yaml`**: this is the kind of app scrape job that `scrape_config_files` is meant to pick up. This file doesn't list the app targets itself.
- **`prometheus.config.yaml`**: the dev counterpart. The header says a second file exists because dev has no node_exporter.

## Notes
- The rule and scrape-config paths are container paths. The files only exist if `compose.production.yaml` or another compose file mounts them.
- App scrape jobs are intentionally kept out of this file, so only the host-layer targets are always present.
