---
source: tests/cross-cutting/worker-scrape.test.ts
source_sha256: 9b909b45adc1b38c6241f89e644d4af3ce5c2e20ba6362b236dfc3e4489af5de
context_sha256: 26151cfbc8d27208abd6609426a8b952e6472bac912388ecd8d3430ae1283da9
generated_at: 2026-12-14T15:32:12.525572+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/worker-scrape.test.ts

## Purpose
A cross-cutting test that checks the worker process is actually scraped by Prometheus on the correct port. Two alert counters (`queue_jobs_dead_lettered_total`, `webhook_delivery_attempts_total`) move only in the worker process. If the Prometheus config has no `worker` job, or its port drifts from `NODE_WORKER_PORT`, the `QueueJobsParked` and `WebhookDeliveriesFailingEverywhere` alerts would go silent with no warning.

## Key elements
- `PrometheusConfig`: the part of a Prometheus config the test reads, which is only `scrape_configs` (job name, `metrics_path`, `authorization`, `static_configs` targets).
- `AlertRules`: the part of the alert rules file the test reads, which is groups of rules (`alert`, `expr`, `for`, `labels.severity`).
- `text(relative)`: reads a repo-relative file as UTF-8, resolved against `REPO_ROOT`.
- `jobOf(file, job)`: parses a Prometheus YAML file and returns the scrape job with the given name.
- `workerPort`: `serverConfig().NODE_WORKER_PORT` as a string, used as the single source of truth for the port.
- `describe.each` over two scrape configs (`docker/observability/prometheus.app-scrape.yaml` and `docker/observability/prometheus.app-scrape.production.yaml`), each with two tests:
  - The `worker` job targets `worker:<workerPort>`. It uses the same `metrics_path` and `authorization` as the `api` job, and the `api` job must define both.
  - The second `static_configs` entry targets `worker-heavy:<workerPort>`, so the heavy worker is in the same job and one alert covers both.
- `WorkerDown` test: in `docker/observability/prometheus.alert-rules.yaml`, `WorkerDown` has `expr` of `up{job="worker"} == 0`. Its `for` and `labels.severity` equal those of `ApiDown`.

## Relationships
- `src/infrastructure/runtime/config.ts`: provides `serverConfig()`. The test reads `NODE_WORKER_PORT` from it and compares it with the ports in the Prometheus YAML.
- `tests/support/paths.ts`: provides `REPO_ROOT` (imported as `@tests/paths`), which locates the YAML files on disk.

## Notes
- The tests rely on target order. The worker is expected at `static_configs[0]` and the heavy worker at `static_configs[1]`.
- Several assertions compare the worker against the `api` job (`metrics_path`, `authorization`, and for `WorkerDown`, `ApiDown`'s `for` and severity), so the worker config stays in step with the API's.
- It uses globals `describe`, `it` and `expect` with no import, so the test runner provides them.
