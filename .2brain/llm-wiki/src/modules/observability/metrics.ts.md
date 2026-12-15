---
source: src/modules/observability/metrics.ts
source_sha256: 045423bb6ec9686327dda2176546a9783ee7b762a61b80f7ec4b8d5fa4b1e0c9
context_sha256: ee6b6f03ba2c6c0aadafe49781845ace0ffd3e2387b7b855424fae3ea9af9005
generated_at: 2026-12-14T13:13:52.832571+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/metrics.ts

## Purpose
Defines the `dependency_up` Prometheus gauge, which reports whether each backing service (`database`, `cache`, `queue`) is serving. It exists for the `DependencyUnavailable` alert. When Mongo is down, the job and outbox gauges stop reporting, so rules that read them go blind. This gauge is the signal that a dependency died. The module doc links to `docs/modules/observability.md#alert-rules`.

## Key elements
- `_dependencyUp`: a `prom-client` `Gauge` named `dependency_up`, labelled by `dependency` and registered on `metricsRegistry`. It is a module-level side effect and is not exported.
- `collect()` hook: runs at scrape time. It resets the gauge, then iterates `Object.entries(dependencyHealth())`. It sets 1 for `ready` and 0 for any other status except `disabled`, which it skips.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, where the gauge is registered.
- `src/modules/observability/services/dependency-health.ts`: supplies `dependencyHealth()`, the in-memory status read. The file's doc says `GET /observability/health` folds the same read.
- `src/modules/observability/module.ts` and `src/modules/observability/tests/unit/dependency-up.test.ts`: neighbors in the dependency graph. This file's content shows no direct interaction with either.

## Notes
- `connecting` reports 0. The alert rule's `for` clause is meant to ride out a normal startup.
- `disabled` dependencies (Redis or RabbitMQ not configured) get no sample. Absence is treated as a supported deployment, not a fault. Alerts should not expect a 0 for them.
- `dependencyHealth()` is a memory read, so a scrape does no I/O. The gauge still answers when the dependency itself is unreachable.
- `reset()` runs on every collect, so stale label values never persist.
- The gauge only registers when this file is imported.
