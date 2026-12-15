---
source: docker/observability/prometheus.app-scrape.production.yaml
source_sha256: 16eb916a2e6c778f74113fad22db7d34dcd8db6f87c4f7e20d1fc89c348fa0ea
context_sha256: dd3627b8463be10dcb14b5da0ff9783f55e9fe9b2054c34b64aa1733056e1e87
generated_at: 2026-12-14T09:54:35.258763+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/prometheus.app-scrape.production.yaml

## Purpose
Defines the application's Prometheus scrape jobs for the production `monitoring` profile. It is loaded through `scrape_config_files` in `prometheus.production.config.yaml` and covers the API and the queue worker, both authenticated with the `metrics_token` secret.

## Key elements
- **`api` job**: scrapes `app:3000` at `/observability/metrics`. A relabel rule sets `instance` to `api`, so alerts and dashboards don't carry a container address.
- **`worker` job**: scrapes `worker:3010` (labelled `instance: worker`) and `worker-heavy:3010` (labelled `instance: worker-heavy`) at the same path. Both worker roles sit under one job.
- **Authorization**: both jobs use a Bearer token read from `/run/secrets/metrics_token` via `credentials_file`.

## Relationships
- `prometheus.production.config.yaml` pulls this file in via `scrape_config_files`.
- `prometheus.app-scrape.yaml` is the local counterpart. The ports here are literals "as in the local file".

## Notes
- Prometheus does no variable substitution, so `3000` must be kept equal to `NODE_PORT`. The worker port `3010` is likewise a literal for `NODE_WORKER_PORT`. The production service is named `app`.
- The `metrics_token` compose secret is the same file the app reads its `NODE_METRICS_TOKEN` from. Prometheus re-reads it on every scrape, so rotating the token needs no restart on the Prometheus side.
- The `worker` job is needed because `queue_jobs_dead_lettered_total` and `webhook_delivery_attempts_total` move only in the worker. Without it, the `QueueJobsParked` and `WebhookDeliveriesFailingEverywhere` alerts would never fire. `QueueJobsParked` and `WorkerDown` cover either worker role.
