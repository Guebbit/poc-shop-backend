---
source: src/modules/observability/openapi.yaml
source_sha256: a6392a0a2b573f7ef3f607553bc8be9653a4badd9c9a76c6070b90301efbdf94
context_sha256: b4c431dd4586fda50ae7cd68c8664980f3f8b7e5994ef70f8449c06c5f7ee844
generated_at: 2026-12-19T11:38:47.924114+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the observability module (version `0.1.0`). It describes the module's operational endpoints (events stream, health, Prometheus metrics, JSON metrics overview, incident audit log) under a single `Observability` tag (`x-family: Core`). Shared responses, headers, parameters and the `Problem` schema are referenced from a shared root contract (`openapi.root.yaml`) outside this module.

## Key elements
- `GET /observability/events` (`getObservabilityEvents`): Server-Sent Events stream (`text/event-stream`). It sends `metrics.snapshot` on connect, then periodic `metrics.updated` and `heartbeat` events. It uses `cookieAuth`, because an EventSource can't set an Authorization header. The guard is `requirePermissionViaCookie`, and the credential is the HttpOnly refresh cookie.
- `GET /observability/health` (`getObservabilityHealth`): detailed, authenticated readiness snapshot for a dashboard. It includes uptime, memory, system and telemetry-wiring detail. `dependencies` performs no I/O and reads existing adapter connection state, while `jobs`, `queues` and `outbox` read live. It requires `bearerAuth` with `read:ObservabilitySnapshot` and returns `ObservabilityHealth`.
- `GET /observability/metrics` (`getObservabilityMetrics`): raw Prometheus text (exposition format 0.0.4) for scraping. It uses `metricsBearer`, a static bearer credential checked by `isMetricsScraper`.
  - `503`: no metrics token is configured. The endpoint denies by default and returns `application/problem+json`.
  - `500`: the registry can't be read. It returns plain Prometheus text rather than a problem body, and is marked `x-not-problem: true`.
- `GET /observability/metrics/overview` (`getObservabilityMetricsOverview`): JSON KPI summary (`ObservabilityMetricsSummary`) for dashboards. It also includes totals that other modules add. It requires `read:ObservabilitySnapshot`.
- `GET /observability/audit` (`listObservabilityAuditEntries`): paginated, newest-first list of recent incident events from the persisted audit trail. These are security refusals, failed sign-ins, failed second-factor or OAuth sign-ins, replayed refresh tokens, and webhook subscriptions disabled for failing. It returns `AuditLogsResponse` and requires `read:ObservabilitySnapshot`.
  - Filters: `actor`, `action`, `outcome` (`success`/`failure`), `since` (exclusive), `until` (inclusive), plus the shared `PageParam` and `PageSizeParam`.
  - Errors: `422` uses the shared `ValidationError` response.
- Local schemas under `components.schemas`:
  - `ObservabilityHealthTelemetry`: which telemetry sinks are wired (`loki`, `otel`, `umami`, `faro`, `analytics`). `analytics` has `provider` (`umami`/`posthog`/`none`) and `configured`.
  - `DependencyStatus`: an enum of `ready`, `connecting`, `unavailable` and `disabled`.
  - The file also references `ObservabilityHealth`, `ObservabilityMetricsSummary` and `AuditLogsResponse`. Their definitions are not shown in the visible portion.

## Relationships
- `module.ts`: the module implementation. The contract's comments name its guards, `requirePermissionViaCookie` and `isMetricsScraper`.
- `authorization.yaml`: the sibling file that likely defines the security schemes and permission scopes these operations reference (`bearerAuth` with `read:ObservabilitySnapshot`, `cookieAuth`, `metricsBearer`). This is inferred from the names, not shown here.
- `asyncapi.yaml`: the sibling async contract. It likely describes the event channel behind the SSE stream, but this file doesn't say so.

## Notes
- The shared responses (`Unauthorized`, `Forbidden`, `ValidationError`), the `PageParam`/`PageSizeParam` parameters, the `CacheControlNoStore` header and the `Problem` schema come from the shared root contract via `$ref`.
- `/observability/health` is not the container liveness probe (`GET /livez`) or the load balancer readiness probe (`GET /readyz`). It is the detailed authenticated view.
- Telemetry flags are read from the environment and never probed. They are kept out of `status` on purpose, so losing a sink doesn't make an instance look unable to serve traffic.
- Audit `ip` values are keyed digests (`hmac:` plus 12 hex characters). They can be compared across rows but not read.
- Audit entries are retained for a deployment-configured period (180 days by default).
- `meta.totalItems` counts all matching incidents, not just the returned page.
- The audit log has no `sort` parameter.
- The audit endpoint is platform-operator scoped. A tenant admin's `GET /audit` covers customer activity.
- The description says the audit endpoint "Requires the platform operator's observability key", but the security block is `bearerAuth` with `read:ObservabilitySnapshot`.
- The tag description says protected endpoints require the admin role, while the operation descriptions say operator role. This is an inconsistency in the file.
