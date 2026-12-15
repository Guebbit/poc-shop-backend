---
source: docker/observability/prometheus.config.yaml
source_sha256: ef602f4276f4b4cc14216f3a684a0336c667c4177c1f3431590f7242b7670999
context_sha256: 37f6bff83b44d3b7503faab6e208a770bb81bfb41edf3cedd530640b3d3768d4
generated_at: 2026-12-14T09:54:57.473922+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.config.yaml

## Purpose
Base Prometheus configuration for the dev `observability` Docker profile. It defines the host layer (Prometheus and Alertmanager scraping themselves), loads alert rules, and sets up an optional hook for app scrape jobs supplied by other compose files.

## Key elements
- **`global`**: `scrape_interval` and `evaluation_interval` are both `15s`.
- **`rule_files`**: loads `/etc/prometheus/rules/*.yml`.
- **`alerting.alertmanagers`**: sends firing alerts to `alertmanager:9093`.
- **`scrape_config_files`**: loads `/etc/prometheus/scrape.d/*.yml`. A compose file mounts these for the app's jobs, on core and the shop. If no file is mounted there, no job is added.
- **`scrape_configs`**: two static jobs.
  - `prometheus` scrapes `localhost:9090`.
  - `alertmanager` scrapes `alertmanager:9093`.

## Relationships
- **`prometheus.alert-rules.yaml`** and **`prometheus.infra-rules.yaml`**: these are the rule files expected under the rules directory matched by `rule_files`. The glob matches `*.yml`, so the mounted filenames must end in `.yml`. The alerting rules in `prometheus.infra-rules.yaml` read the `prometheus` and `alertmanager` jobs defined here, covering failed notifications and rule evaluation errors.
- **`prometheus.app-scrape.yaml`**: the app's scrape jobs, delivered via the `scrape_config_files` glob.
- **`loki.config.yaml`**: no direct interaction is visible in this file.

## Notes
- The glob patterns use `.yml`, while the neighboring source files use `.yaml`. They only match if the compose mounts rename them to `.yml`.
- The two self-scrape jobs exist because nothing else would notice Prometheus or Alertmanager misbehaving.
