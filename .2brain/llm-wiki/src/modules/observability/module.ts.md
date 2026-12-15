---
source: src/modules/observability/module.ts
source_sha256: d7f9fb871b4c57025c9f4f461b2e3fe37640d883c9e2b5cbd6ff203ddabedd1a
context_sha256: 94dc45f4afa9269d44f560c76d6f693a9f6a877a7bea09ded8a47b20a7ae3824
generated_at: 2026-12-14T13:13:59.544574+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/module.ts

## Purpose
Manifest entry for the `observability` module, the operator-facing view of the running service: health, a metrics overview, the live SSE stream, the Prometheus scrape endpoint, and the audit trail. It depends on `audit-logs` for `GET /observability/audit`. The Prometheus registry and HTTP counters stay in `infrastructure/observability` because every module registers onto that registry.

## Key elements
- **Default export**: an `AppModule` object (`satisfies AppModule`) with these fields:
  - `name: 'observability'`
  - `mounts`: `router` from `./routes` at `/observability`.
  - `workerMounts`: `workerRouter` from `./worker-routes` at `/observability`. This exposes the scrape on the worker's port, because the worker moves counters the API never does.
  - `config`: `[observabilityConfig.slice]`, which covers the scrape token's placeholder gate and the telemetry sinks.
  - `onRegistered`: see below.
  - `locales`: the `locales` directory next to the file.
  - `personalData: 'none'`: it owns no collection. The audit rows it writes belong to `audit-logs`.
- **`onRegistered(modules)`**: runs once every enabled module is known. It calls `setFigures(resolveFigures(modules))` to collect the totals other modules add to the overview.
- **Side-effect import `./metrics`**: registers the `dependency_up` gauge with the metrics registry at module load.

The module declares no event subscriptions and no seeds.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type and `resolveFigures`. The kernel calls `onRegistered` with the enabled modules.
- `./routes`: provides the API `router`. Every route is authenticated, but not in the same style (see `routes.ts`).
- `./worker-routes`: provides the `workerRouter` mounted on the worker.
- `./config`: provides `observabilityConfig`. Only its `slice` is registered here.
- `./metrics`: imported only for its load-time gauge registration.
- `./services/figures`: `setFigures` stores the resolved figures for the overview to use.

## Notes
- The module reads other domains' counters by string name off the shared registry, for example `metricsRegistry.getSingleMetric('auth_login_total')`. It never imports them. Renaming a counter still compiles but silently breaks the report. `metric-names.test.ts` exists to catch this.
- Figures flow the other way. Each module declares its own `AppModule.figures`, and this module only aggregates them. Only whole-number totals belong there, never one that could single out a person.
- This module cannot import the modules that own the figures. That is why aggregation happens in `onRegistered` rather than at import time.
