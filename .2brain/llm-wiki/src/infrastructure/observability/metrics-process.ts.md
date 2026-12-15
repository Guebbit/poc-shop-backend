---
source: src/infrastructure/observability/metrics-process.ts
source_sha256: 9d92829a85cdb22b36bda86d88f0d7535ea3ba21efcfe8d0344e1719c6bf1c1b
context_sha256: e07c13986b3d678acd613fe9c6e3d4898be9810b40d0159d492dcb03db6ac0a9
generated_at: 2026-12-14T11:09:41.212597+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/metrics-process.ts

## Purpose
Defines process-level Prometheus metrics. Currently this is a single counter for unhandled promise rejections. The app deliberately survives such rejections (per `handleUnhandledRejection`), so this counter makes them visible. The counter registers against the shared metrics registry.

## Key elements
- `processUnhandledRejectionsTotal` — a `prom-client` `Counter` counting promise rejections that no handler caught. Its config comes from `counterConfig(infrastructureMetricData.processUnhandledRejectionsTotal)`, and it is registered on `metricsRegistry`. Any rate above zero indicates a bug: a lost error and unfinished work.

## Relationships
- `metrics-registry.ts` — supplies `metricsRegistry`, the shared registry the counter is registered on.
- `metric-config.ts` — supplies `counterConfig`, which builds the counter's options from the metric data.
- `src/app/error-handling.ts` — the module doc refers to its `handleUnhandledRejection`, which is the intended place for the counter to be incremented. This file does not increment it itself.
- `tests/unit/app/error-handling.test.ts` — related through the error-handling module. This file shows no direct interaction with it.

## Notes
- The file only declares and registers the counter. It contains no increment logic.
- Metric name, help text and other options come from generated metric data (`infrastructureMetricData`, imported from a generated module), not from this file.
- The module doc points to `docs/understand/observability-layer.md#the-layer-in-one-table` for the layer overview.
