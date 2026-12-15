---
source: src/modules/observability/services/health.ts
source_sha256: aa0869921b43d357f61bbf0e34ee05f8e80c4c5b8cc02a29cda492ba6a04425c
context_sha256: 6d608731ce2fa4dbe7eed627b7a0dc29da42c7bab8298dbbca981bba3d12a352
generated_at: 2026-12-14T13:14:45.202071+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/health.ts

## Purpose
Builds the payload for `GET /observability/health`: dependency state, telemetry sink configuration, process and system resources, and the last outcome of every job. It sits with the module's other services so the payload shape lives with the readers it assembles, not in the controller that serves it.

## Key elements
- `buildObservabilityHealth()` is the only export. It returns `Promise<ObservabilityHealth>`.
  - It awaits `jobHealth()`, `queueHealth()` and `outboxCounts()` in parallel. It then reads `processSnapshot()`, `dependencyHealth()` and `resolveAnalyticsProvider()` synchronously.
  - The returned object has these fields:
    - `status`, from `overallStatus(dependencies)`.
    - `environment`, from `nodeEnvironment()`, or `'unset'` if undefined.
    - `service`, from `loggingConfig().NODE_SERVICE_NAME`.
    - `runtimeVersion`, from `process.version`.
    - `uptimeSeconds`.
    - `dependencies`: `database`, `cache` and `queue`, each as `{ status }`.
    - `telemetry`: booleans for `loki`, `otel`, `umami` and `faro`, plus `analytics: { provider, configured }`.
    - `memory`, taken from the snapshot.
    - `system`: `platform`, `cpuCount` and `loadAvg` from `node:os`.
    - `jobs`, `queues` and `outbox`.
    - `timestamp` as an ISO string.

## Relationships
- `./dependency-health`: supplies `dependencyHealth()` and `overallStatus()`. The overall `status` folds every dependency, so Mongo up and Redis down reports `degraded`.
- `./job-health`: `jobHealth()` gives each crontab job's last run.
- `./parked-jobs`: `queueHealth()` gives each worker queue's dead-letter depth.
- `./process-snapshot`: `processSnapshot()` gives `uptimeSeconds` and `memory`.
- `@kernel/outbox`: `outboxCounts()` gives live counts of waiting and parked events.
- `@infrastructure/observability/analytics`: `resolveAnalyticsProvider()` gives the provider `name` and `configured()`.
- `@infrastructure/observability/config`: `analyticsConfig().NODE_UMAMI_HOST`.
- `@infrastructure/runtime/config`: `nodeEnvironment`, `loggingConfig` and `tracingConfig` (`OTEL_EXPORTER_OTLP_ENDPOINT`).
- `../config`: `observabilityConfig()` gives `NODE_LOKI_HOST` and `NODE_FARO_COLLECTOR_URL`.
- `@types`: supplies the `ObservabilityHealth` type.

## Notes
- `telemetry` is deliberately outside the `status` fold. It reports configuration flags read from the environment, not reachability probes. Losing a sink costs visibility, not capability.
- `telemetry.analytics.configured` separates "provider selected but missing credentials" from "a different provider is in use". A provider without credentials warns once and then discards every event.
- `telemetry.umami` is the frontend script origin only. It is not the backend's analytics wiring.
- Each `dependencies` entry is an object rather than a bare string, so fields such as latency can be added later without breaking the shape.
- `memory` is in bytes and uses the same four fields as the SSE stream, so the two sources can be compared directly.
- An unset `NODE_ENV` is reported as `'unset'`. A comment says an unset `NODE_ENV` counts as a deployment (see `isRelaxedEnvironment`).
