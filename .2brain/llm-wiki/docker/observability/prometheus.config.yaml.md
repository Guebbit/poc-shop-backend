---
source: docker/observability/prometheus.config.yaml
source_sha256: ef602f4276f4b4cc14216f3a684a0336c667c4177c1f3431590f7242b7670999
context_sha256: c20ced6a0b6cfbcbf80693f50dfc84ab97219d8f5cd55e805ece904b11578e4f
generated_at: 2026-12-19T10:29:21.702872+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.config.yaml

## Purpose
Base Prometheus configuration for the dev `observability` compose profile. It covers the host layer (Prometheus itself and Alertmanager), loads alert rules mounted into the container, and picks up the app's scrape jobs from a separately mounted file when the tier provides one.

## Key elements
- **`global`**: sets `scrape_interval` and `evaluation_interval` to 15s.
- **`rule_files`**: loads `/etc/prometheus/rules/*.yml`.
- **`alerting.alertmanagers`**: sends firing alerts to `alertmanager:9093`.
- **`scrape_config_files`**: includes `/etc/prometheus/scrape.d/*.yml`. A compose file mounts these for the app (on core and the shop). If no file is mounted, no app jobs exist.
- **`scrape_configs`**: two static jobs:
  - `prometheus`, which scrapes `localhost:9090`.
  - `alertmanager`, which scrapes `alertmanager:9093`.

## Relationships
- `prometheus.infra-rules.yaml`: the comments say its alert rules read the metrics from the `prometheus` and `alertmanager` jobs, such as failed notifications and rule evaluation errors. Nothing else would notice either service misbehaving. It is presumably mounted as a rule file under `/etc/prometheus/rules`.
- `prometheus.app-scrape.yaml`: it presumably supplies the app's scrape jobs through the `scrape_config_files` include.
- `prometheus.production.config.yaml`: a sibling Prometheus config. This file does not reference it.

## Notes
- The app's scrape jobs are deliberately not defined here, so tiers without the scrape file only monitor the host layer.
- The `scrape_config_files` and `rule_files` globs match only the `.yml` extension, not `.yaml`. Mounted files need a `.yml` name inside the container to be loaded.
