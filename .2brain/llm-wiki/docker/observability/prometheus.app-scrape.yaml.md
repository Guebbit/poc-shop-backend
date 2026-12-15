---
source: docker/observability/prometheus.app-scrape.yaml
source_sha256: b569e472e899cde47684f09e0b7b7dcc0eefc753b66fa9773e0d2bd07f80cbe2
context_sha256: ba55f94cf4aa46dde7aa7be952893afbe6491869b31a802ea905d952eaddf04c
generated_at: 2026-12-14T09:54:48.231451+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.app-scrape.yaml

## Purpose
Defines the app's scrape jobs for the dev `observability` profile. It is loaded through `scrape_config_files` in `prometheus.config.yaml`. It covers the API, the queue worker (both roles) and the OTel collector, and the API and worker are scraped behind a static metrics token.

## Key elements
- **`api` job**: scrapes `app:3000` at `/observability/metrics` with a Bearer token read from `credentials_file: /etc/prometheus/secrets/metrics-token`. A relabel rule sets `instance` to `api`.
- **`worker` job**: scrapes `/observability/metrics` with the same token on two targets, `worker:3010` (instance `worker`) and `worker-heavy:3010` (instance `worker-heavy`). It exists because `queue_jobs_dead_lettered_total` and `webhook_delivery_attempts_total` move only in the worker. Without this job the `QueueJobsParked` and `WebhookDeliveriesFailingEverywhere` alerts would never fire.
- **`otel-collector` job**: scrapes the collector's self-observability metrics (queue, exporter health) at `otel-collector:8888/metrics`.
- **`otel-collector-spanmetrics` job**: scrapes `otel-collector:8889/metrics`, which carries the metrics the collector derives from traces (the `traces_service_graph_request_*` family from its servicegraph connector).

## Relationships
- `prometheus.config.yaml` pulls this file in via `scrape_config_files`.
- `otel-collector.config.yaml` is the source of the metrics scraped on ports 8888 and 8889 (collector self-metrics and servicegraph-derived metrics).
- `prometheus.alert-rules.root.yaml` holds the alerts that rely on these jobs. The comments name `QueueJobsParked`, `WebhookDeliveriesFailingEverywhere` and `WorkerDown`.
- `prometheus.app-scrape.production.yaml` is the production counterpart of this dev file.

## Notes
- **Hard-coded ports**: Prometheus has no access to `.env` and does no variable substitution. `3000` must equal `NODE_PORT` and `3010` must equal `NODE_WORKER_PORT`. If they drift, the target goes DOWN with a connection error, which looks like "the API is down" rather than a stale scrape config.
- **Metrics token**: `/observability/metrics` is not public. It exposes request volumes, error rates, latency percentiles and login success/failure counters. Prometheus can't hold a JWT, so it uses a static Bearer credential.
- **Token file**: `npm run setup` writes the file with the API's `NODE_METRICS_TOKEN`, and `compose.override.yaml` mounts it read-only. Prometheus re-reads the file on every scrape, so rotating the token needs no Prometheus restart.
- **Separate collector ports**: 8888 answers "is the collector healthy" and 8889 answers "what did it compute", which is why they are separate jobs. Grafana's Tempo datasource reads the 8889 series for its Service Graph tab.
