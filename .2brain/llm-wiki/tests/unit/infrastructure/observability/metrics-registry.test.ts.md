---
source: tests/unit/infrastructure/observability/metrics-registry.test.ts
source_sha256: bf18657e11889dbe4a1bd37fe69440a064defd59989f9d4965d4199b8b571a97
context_sha256: 3e15fba19bc6fbfd9ceddba91c8381e1bffb05d406f1c22f85e7e9c65ce9b7ab
generated_at: 2026-12-19T12:46:10.455426+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/metrics-registry.test.ts

## Purpose
Unit tests for the Prometheus metrics registry. They check that `getPrometheusMetrics()` exposes the standard process/Node families and the job-related gauges. They also check that the scrape degrades gracefully when Mongo is down or the lease query fails, and that labelled alert counters start at 0.

## Key elements
- **`mockedListLeaseSummaries`**: `jest.mocked` handle on the module-mocked `listLeaseSummaries`. It is reset in `afterEach` for the job gauge suites.
- **`withReadyState(state)`**: helper that overrides `connection.readyState` with `Object.defineProperty`, so no database is opened. The comment says it is the same helper as in `dependency-health.test.ts`.
- **`getPrometheusMetrics — standard families`**: asserts the output contains `# HELP process_uptime_seconds` and `nodejs_eventloop_lag_seconds`. `beforeEach` pins the ready state to 0.
- **`job_last_success_timestamp_seconds`**:
  - With Mongo disconnected (`readyState` 0), the lease reader is not called and no series is reported.
  - With Mongo connected (`readyState` 1), it emits one series per job that has a `lastSuccessAt`. A job that never succeeded gets no series, rather than `0`.
  - If the query rejects, the scrape still resolves and the gauge has no series.
- **`job_last_run_timestamp_seconds`**:
  - It follows the same disconnected and query-failure behaviour as the success gauge.
  - It reports jobs that have run but never succeeded, which the success gauge omits.
- **`job_stale_after_seconds`**: uses `setJobStaleThresholds` to check the exported values. A declared `staleAfter` is exported as is (1800). A job with no value gets the default (172800). `'none'` becomes `+Inf`.
- **`labelled alert counters`**: dynamically imports `security-events`, `@modules/account/metrics` and `@modules/observability/audit`. It then asserts that these counters are exported with value 0:
  - `security_events_total` for `security.api_key.revoked` and `security.metrics_token.invalid`
  - `auth_one_time_token_rejected_total{flow="email_change"}`
  - `account_export_failed_total`

## Relationships
- **`src/infrastructure/observability/metrics-registry.ts`**: the module under test. It supplies `getPrometheusMetrics` and `setJobStaleThresholds`.
- **`src/infrastructure/persistence/lease.ts`**: `listLeaseSummaries` is replaced by a Jest module mock. Its resolved or rejected value drives the job gauges.
- **`src/infrastructure/runtime/database.ts`**: its `connection` object has `readyState` overridden to simulate connected and disconnected states.

## Notes
- The standard-families `beforeEach` pins `readyState` to 0 on purpose. Otherwise the scrape reads whatever state the shared connection was left in, and the job gauges would call the unmocked lease reader.
- The `readyState` override is never restored, so each test must set the state itself.
- The `job_stale_after_seconds` and counter tests call `withReadyState(0)`, so the lease reader is not involved.
- The payments module's own counter tests live in `src/modules/payments/tests/unit/metrics-start-at-zero.test.ts`.
- The counter test imports its modules dynamically, which registers their counters before the scrape.
- The expected timestamps are epoch seconds. For example, `2026-01-01T00:00:00Z` is `1767225600`.
