---
source: src/modules/observability/services/health.ts
source_sha256: aa0869921b43d357f61bbf0e34ee05f8e80c4c5b8cc02a29cda492ba6a04425c
context_sha256: 6d608731ce2fa4dbe7eed627b7a0dc29da42c7bab8298dbbca981bba3d12a352
generated_at: 2026-12-19T11:39:02.585332+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/health.ts

## Purpose
Builds the payload for `GET /observability/health`: dependency state, telemetry sink configuration, process and system resources, and each job's last outcome. It sits with the other observability services so the payload shape lives next to the readers it assembles, not in the controller that serves it.

## Key elements
- `buildObservabilityHealth()` is the file's only export. It returns `Promise<ObservabilityHealth>`.
  - It awaits `jobHealth()`, `queueHealth()` and `outboxCounts()` together. Everything else is read synchronously.
  - `status` comes from `overallStatus(dependencies)`.
  - Other fields:
    - `environment`: `nodeEnvironment()`, or `'unset'` when `NODE_ENV` is missing.
    - `service`: the logging config's `NODE_SERVICE_NAME`.
    - `runtimeVersion`: `process.version`.
    - `uptimeSeconds` and `memory`: taken from `processSnapshot()`.
    - `system`: platform, CPU count and load average from `node:os`.
    - `timestamp`: an ISO string.
  - `dependencies` holds `database`, `cache` and `queue`. Each is an object `{ status }`, so fields like latency can be added later without a breaking change.
  - `telemetry` holds:
    - `loki`, `otel`, `umami` and `faro`: booleans derived from config values (`NODE_LOKI_HOST`, `OTEL_EXPORTER_OTLP_ENDPOINT`, `NODE_UMAMI_HOST`, `NODE_FARO_COLLECTOR_URL`).
    - `analytics`: `{ provider: name, configured }`, taken from `resolveAnalyticsProvider()`.
  - `jobs`, `queues` and `outbox` are passed through from the readers listed above.

## Relationships
- `dependency-health.ts` supplies `dependencyHealth()` and `overallStatus()`.
- `job-health.ts` supplies `jobHealth()`, the last outcome of every job.
- `parked-jobs.ts` supplies `queueHealth()`, the dead-letter depth per worker queue.
- `process-snapshot.ts` supplies `processSnapshot()`, which provides uptime and memory.
- `@kernel/outbox` supplies `outboxCounts()`, the live counts of waiting and parked events.
- `@infrastructure/observability/analytics` supplies `resolveAnalyticsProvider()`.
- Config sources:
  - `@infrastructure/runtime/config`: `nodeEnvironment`, `loggingConfig`, `tracingConfig`.
  - `../config`: `observabilityConfig`.
  - `@infrastructure/observability/config`: `analyticsConfig`.
- `@types` supplies the `ObservabilityHealth` return type.
- `src/modules/observability/services/index.ts` and `src/modules/observability/tests/unit/health-identity.test.ts` are listed as graph neighbors. The file content doesn't show how they use it.

## Notes
- Only `dependencies` feed the overall `status`. For example, Mongo up with Redis down reports `degraded`. `telemetry` is left out on purpose, because losing a sink costs visibility and not capability.
- `telemetry` values are configuration flags, not reachability probes. The block is named `telemetry` rather than `integrations` so it isn't mistaken for a health check.
- `telemetry.umami` and `telemetry.faro` describe frontend observability. They are separate from the backend `analytics` entry. `analytics.configured` reports whether the selected provider has its credentials. Without them, the provider warns once and discards every event.
- `memory` is reported in bytes, with the same four fields as the SSE stream, so the two are directly comparable.
