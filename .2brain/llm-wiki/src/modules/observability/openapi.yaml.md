---
source: src/modules/observability/openapi.yaml
source_sha256: a6392a0a2b573f7ef3f607553bc8be9653a4badd9c9a76c6070b90301efbdf94
context_sha256: 220c1c864230fa83870a4e1dd1e551602276c0a0b361cc85c50210e6b755a430
generated_at: 2026-12-14T13:14:22.018011+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the observability module (`info.version` 0.1.0). It declares the module's HTTP endpoints, covering health, Prometheus metrics, a JSON metrics overview, an incident audit feed and a live SSE stream. It also defines the response schemas that only these paths use. All operations are filed under one tag, `Observability` (family `Core`). Protected endpoints require an admin or operator role.

## Key elements
- **Tag `Observability`**: the single tag all operations use.
- **`GET /observability/events`** (`getObservabilityEvents`): a Server-Sent Events stream (`text/event-stream`) for demo dashboards.
  - It sends `metrics.snapshot` on connect, then periodic `metrics.updated` and `heartbeat` events.
  - Auth is `cookieAuth`, enforced by `requirePermissionViaCookie`. An EventSource can't set an Authorization header, so the HttpOnly refresh cookie is the credential.
  - Errors: 401 and 403.
- **`GET /observability/health`** (`getObservabilityHealth`): a detailed, authenticated readiness snapshot for a dashboard card.
  - It returns `ObservabilityHealth`: uptime, memory, system and telemetry-wiring detail, and which backing service is missing.
  - `dependencies` does no I/O and reads connection state from each adapter. `jobs`, `queues` and `outbox` read live.
  - It is not the container liveness probe (`GET /livez`) or the load-balancer readiness probe (`GET /readyz`).
  - Auth is `bearerAuth` with scope `read:ObservabilitySnapshot`.
- **`GET /observability/metrics`** (`getObservabilityMetrics`): raw Prometheus exposition text (format 0.0.4) for scraping.
  - Auth is `metricsBearer`, a static bearer credential checked by `isMetricsScraper`, because Prometheus can't log in or refresh a token.
  - 503 means no metrics token is configured. The endpoint denies by default and returns a `Problem` body with `Cache-Control: no-store`.
  - 500 returns `text/plain` instead of a problem body (`x-not-problem: true`), because scrapers parse only the exposition format.
- **`GET /observability/metrics/overview`** (`getObservabilityMetricsOverview`): a JSON summary for KPI cards and charts, returned as `ObservabilityMetricsSummary`. It includes the totals other modules add. Auth is `bearerAuth` with `read:ObservabilitySnapshot`.
- **`GET /observability/audit`** (`listObservabilityAuditEntries`): the most recent incident events from the persisted audit trail, newest first, returned as `AuditLogsResponse`.
  - Incidents are security refusals (`security.*`), failed sign-ins, a failed second factor or OAuth sign-in, a replayed refresh token, and a webhook subscription disabled for failing.
  - It excludes tenant-customer activity, which belongs to a tenant admin's `GET /audit`.
  - Each `ip` is a keyed digest (`hmac:` plus 12 hex characters).
  - Retention is deployment-configured, 180 days by default.
  - `meta.totalItems` counts all matching incidents, not just the returned page.
  - Query filters: `actor` (max 64 characters), `action` (max 100), `outcome` (`success` or `failure`), `since` (exclusive) and `until` (inclusive), both ISO-8601 date-times. It also takes the shared `PageParam` and `PageSizeParam`.
  - Errors: 401, 403 and 422.
- **Component schemas** (this module only):
  - `ObservabilityHealthTelemetry` has booleans `loki`, `otel`, `umami` and `faro`. Its `analytics` object has `provider` (`umami`, `posthog` or `none`) and `configured`.
  - `DependencyStatus` is an enum of `ready`, `connecting`, `unavailable` and `disabled`.
  - The paths also reference `ObservabilityHealth`, `ObservabilityMetricsSummary` and `AuditLogsResponse`.

## Relationships
- **`src/modules/observability/asyncapi.yaml`**: the sibling contract for the same module. The SSE endpoint `/observability/events` is the HTTP side of what the AsyncAPI file likely describes. The shown content has no explicit reference to it.

## Notes
- The three auth modes differ on purpose: a cookie for SSE, a static metrics bearer for Prometheus, and a bearer with the `read:ObservabilitySnapshot` scope for dashboard JSON.
- The telemetry flags report what the deployment is wired to. They are read from the environment and never probed, and they are deliberately kept out of `status`.
- The metrics endpoint's 500 response is the exception to the module's problem-body convention.
