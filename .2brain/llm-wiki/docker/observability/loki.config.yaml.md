---
source: docker/observability/loki.config.yaml
source_sha256: e6295d26e9f8381a67f7fbd8f876a1dccb6fe24f2849c8a398e28e5315bd7841
context_sha256: d4758c39ccf9365e31e23bfa047721774098a054500d037f10773952e3e508d3
generated_at: 2026-12-19T10:27:47.577696+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki.config.yaml

## Purpose
Configures a single-process, local-mode Loki instance for the observability stack. Loki needs explicit schema and storage settings even locally, so this file sets up filesystem-backed storage with one week of retention for quick debugging.

## Key elements
- **`auth_enabled: false`**: disables multi-tenancy and auth.
- **`server`**: HTTP API on port `3100` (used by Grafana and Alloy) and internal gRPC on `9096`.
- **`common`**:
  - Single-node setup with `instance_addr: 127.0.0.1` and `replication_factor: 1`.
  - Ring kvstore is `inmemory`, so no distributed backend is needed.
  - Data lives under `/var/loki`, with chunks in `/var/loki/chunks` and rules in `/var/loki/rules`.
- **`query_range.results_cache`**: embedded in-process cache, enabled, capped at 100 MB.
- **`schema_config`**: one entry starting `2020-10-24` using `tsdb` store, `filesystem` object store, schema `v13`, and index prefix `index_` with a 24h period.
- **`ruler.alertmanager_url`**: `http://alertmanager:9093`, the target for Loki alerting rules.
- **`limits_config.retention_period`**: `168h` (7 days).
- **`compactor`**: working directory `/var/loki/compactor`, `retention_enabled: true`, and `delete_request_store: filesystem`. Retention is enforced by the compactor.

## Relationships
- **`compose.yaml` / `compose.override.yaml`**: presumably where the Loki service is defined and this config is mounted. The `/var/loki` paths must match the container's volume layout.
- **`grafana.datasources.yaml`**: Grafana queries Loki over the HTTP port `3100` set here.
- **`alertmanager.config.template.yaml`**: this file doesn't reference it. The ruler's `alertmanager_url` points at the host `alertmanager` on port `9093`, so that template presumably configures the service answering there.
- **`loki.app.rules.yaml`**: alerting rules that the ruler can evaluate. The ruler reads from `/var/loki/rules`.
- **`github/workflows/ci.yml`**: related in the graph. The file shows no direct interaction.

## Notes
- The `ruler` section only sets `alertmanager_url`. Rule storage comes from `common.storage.filesystem.rules_directory`.
- `retention_period` has no effect without `compactor.retention_enabled: true`, which is set here.
- The `alertmanager` hostname resolves only inside the compose network.
