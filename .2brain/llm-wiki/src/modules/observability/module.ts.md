---
source: src/modules/observability/module.ts
source_sha256: d7f9fb871b4c57025c9f4f461b2e3fe37640d883c9e2b5cbd6ff203ddabedd1a
context_sha256: 1558daff87caf89b4a27fb19e59b23652a49cb22a630a6dbe762c2f39f043aef
generated_at: 2026-12-19T11:38:27.064022+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/module.ts

## Purpose
Manifest entry for the `observability` module, the operator-facing view of the running service: health, a metrics overview, the live SSE stream, the Prometheus scrape endpoint, and the audit trail. It wires the module's routes, config and locales into the kernel registry and collects the totals other modules contribute to the overview.

## Key elements
- **default export** (`satisfies AppModule`): the manifest.
  - `name: 'observability'`.
  - `mounts`: `router` at `/observability` on the API.
  - `workerMounts`: `workerRouter` at `/observability` on the worker's port. The worker moves counters the API never does, so the scrape is repeated there.
  - `config`: `[observabilityConfig.slice]`, which covers the scrape token's placeholder gate and the telemetry sinks.
  - `onRegistered`: see below.
  - `locales`: the `locales` directory beside the file.
  - `personalData: 'none'`: the module owns no collection of its own. The audit rows it writes belong to `audit-logs`.
- **`onRegistered(modules)`**: runs once every enabled module is known. It calls `resolveFigures(modules)` and passes the result to `setFigures`. This is how per-module totals reach the overview without this module importing their owners.
- **`import './metrics'`**: a side-effect import that registers the `dependency_up` gauge with the metrics registry at load.

## Relationships
- `src/kernel/registry.ts`: provides the `AppModule` type and `resolveFigures`.
- `./routes` (`router`): the API routes. The module doc says every route is authenticated, but not in the same style, and points to `routes.ts` for details.
- `./worker-routes` (`workerRouter`): the worker-port scrape routes.
- `./config` (`observabilityConfig`): supplies the config slice.
- `./services/figures` (`setFigures`): stores the resolved figures.
- `./metrics`: loaded for its side effect, the `dependency_up` gauge.
- `src/modules/audit-logs/module.ts`: a dependency. `GET /observability/audit` relies on `audit-logs`, which owns the audit rows.
- `openapi.yaml` files (this module's and `audit-logs`'s): not imported here. They sit alongside the module as API specs.

## Notes
- The Prometheus registry and the HTTP counters stay in `infrastructure/observability`, because every module registers onto that same registry.
- This module reads other domains' counters **by string** from the shared registry, for example `metricsRegistry.getSingleMetric('auth_login_total')`, and never by import. Renaming a counter still compiles but silently breaks the report. `metric-names.test.ts` exists to catch this.
- Figures added through `AppModule.figures` must be whole-number totals only. Never add one that could single out a person.
