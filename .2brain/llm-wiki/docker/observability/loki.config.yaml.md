---
source: docker/observability/loki.config.yaml
source_sha256: e6295d26e9f8381a67f7fbd8f876a1dccb6fe24f2849c8a398e28e5315bd7841
context_sha256: 23466df08aad3b69a6aae288be19f468a5ee9b5b9186510739861755057fd5fb
generated_at: 2026-12-14T09:53:12.956872+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki.config.yaml

## Purpose
Single-process Loki configuration for the local observability stack. Loki needs explicit schema and storage setup even in local mode, so this file configures filesystem-backed storage with one week of log retention for quick debugging.

## Key elements
- `auth_enabled: false`: no multi-tenancy or auth.
- `server`: HTTP API on port `3100` (used by Grafana and Alloy) and internal gRPC on `9096`.
- `common`: single-node setup. Instance address is `127.0.0.1`, path prefix is `/var/loki`, and chunks and rules are stored on the filesystem. Replication factor is 1 and the ring uses an `inmemory` kvstore.
- `query_range.results_cache`: embedded in-process cache, enabled, 100 MB max.
- `schema_config`: one schema entry from `2020-10-24` using `tsdb` index, `filesystem` object store, schema `v13`, and index prefix `index_` with a 24h period.
- `ruler.alertmanager_url`: `http://alertmanager:9093`, so Loki alerting rules can be forwarded to Alertmanager when used.
- `limits_config.retention_period`: `168h` (7 days).
- `compactor`: working directory `/var/loki/compactor`, `retention_enabled: true`, and `delete_request_store: filesystem`. The compactor is what enforces the retention period.

## Relationships
- `loki.faro.rules.yaml`: a Loki rules file in the same directory. This config sets the ruler's rules directory to `/var/loki/rules` and points it at Alertmanager.
- `prometheus.config.yaml` and `prometheus.production.config.yaml`: sibling observability configs. Nothing in this file references them.

## Notes
- The ports, the `alertmanager` hostname, and the `/var/loki` paths are assumed to match the Docker Compose setup, which is not visible here.
- The config is meant for local use only: the filesystem store, in-memory ring, and replication factor of 1 are not suited to a distributed deployment.
