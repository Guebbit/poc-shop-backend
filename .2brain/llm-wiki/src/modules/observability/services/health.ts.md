---
source: src/modules/observability/services/health.ts
source_sha256: aa0869921b43d357f61bbf0e34ee05f8e80c4c5b8cc02a29cda492ba6a04425c
context_sha256: 6d608731ce2fa4dbe7eed627b7a0dc29da42c7bab8298dbbca981bba3d12a352
<<<<<<< HEAD
generated_at: 2026-12-14T13:14:45.202071+00:00
=======
generated_at: 2026-12-19T06:22:56.249177+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/health.ts

## Purpose
<<<<<<< HEAD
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
=======
Builds the payload for `GET /observability/health`: dependency state, telemetry sink configuration, process and system resources, and each job's last outcome. It lives with the observability services so the payload shape stays next to the readers it assembles, not in the controller that serves it.

## Key elements
- `buildObservabilityHealth()` is the file's only export. It returns `Promise<ObservabilityHealth>`. It awaits `jobHealth()`, `queueHealth()` and `outboxCounts()` in parallel. It then reads `processSnapshot()`, `dependencyHealth()` and `resolveAnalyticsProvider()` synchronously. The returned object has these fields:
  - `status`: `overallStatus(dependencies)`.
  - `environment`: `nodeEnvironment()`, or the string `'unset'` if undefined.
  - `service`: `loggingConfig().NODE_SERVICE_NAME`.
  - `runtimeVersion`: `process.version`.
  - `uptimeSeconds`: from the process snapshot.
  - `dependencies`: `database`, `cache` and `queue`, each as `{ status }`.
  - `telemetry`: see below.
  - `memory`: taken from the snapshot.
  - `system`: `platform`, `cpuCount` and `loadAvg`, read from `node:os`.
  - `jobs`, `queues` and `outbox`.
  - `timestamp`: an ISO string.
- `telemetry` holds these fields:
  - `loki`, `otel`, `umami` and `faro`: booleans derived from whether the matching config value is set.
  - `analytics`: `{ provider: name, configured }`, taken from the resolved analytics provider.

## Relationships
- `dependency-health.ts` supplies `dependencyHealth` and `overallStatus`. The top-level `status` is folded from these.
- `job-health.ts` supplies `jobHealth` for the `jobs` field.
- `parked-jobs.ts` supplies `queueHealth` for the `queues` field, which reports dead-letter depth per worker queue.
- `process-snapshot.ts` supplies `processSnapshot` for uptime and memory.
- `@kernel/outbox` supplies `outboxCounts`, the live counts of waiting and parked events.
- `@infrastructure/observability/analytics` supplies `resolveAnalyticsProvider`.
- Config sources:
  - `@infrastructure/runtime/config`: `nodeEnvironment`, `loggingConfig`, `tracingConfig`.
  - `../config` (`observabilityConfig`): the Loki host and the Faro collector URL.
  - `@infrastructure/observability/config` (`analyticsConfig`): the Umami host.
- `src/types/index.ts` provides the `ObservabilityHealth` type, imported as `@types`.
- `src/modules/observability/tests/unit/health-identity.test.ts` is the related unit test.

## Notes
- `status` is folded only from `dependencies`. `telemetry` is deliberately excluded: those sinks are written to, so losing one costs visibility rather than capability.
- `telemetry` values are configuration flags read from the environment. They are not reachability probes.
- `telemetry.umami` and `telemetry.faro` describe frontend observability. They are separate from the backend's `analytics` block.
- `analytics.configured` shows whether the selected provider has the credentials it needs. The code comments say a provider selected without credentials warns once and then discards every event.
- Each dependency is an object rather than a bare string so that per-dependency fields such as latency can be added later without breaking the shape.
- Memory is reported in bytes, with the same four fields the SSE stream publishes.
- The code comment says an unset `NODE_ENV` counts as a deployment (see `isRelaxedEnvironment`), which is why it is reported as `'unset'`.
>>>>>>> core
