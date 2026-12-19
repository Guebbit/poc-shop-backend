---
source: tests/unit/infrastructure/observability/metrics-registry.test.ts
<<<<<<< HEAD
source_sha256: 10d0d1c1edd7afebc839bb5667b5375c67bbe52eb13853e0ae786678fe91d8e2
context_sha256: 3e15fba19bc6fbfd9ceddba91c8381e1bffb05d406f1c22f85e7e9c65ce9b7ab
generated_at: 2026-12-14T16:28:09.301315+00:00
=======
source_sha256: 5b05713319f52445b52b6ae962b606ddd2b819c70a3682d8a3159075ee5e0066
context_sha256: 3e15fba19bc6fbfd9ceddba91c8381e1bffb05d406f1c22f85e7e9c65ce9b7ab
generated_at: 2026-12-19T06:36:36.282808+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/metrics-registry.test.ts

## Purpose
<<<<<<< HEAD
Unit tests for the Prometheus output of `getPrometheusMetrics()`. They check that the standard metric families are present, that the job-related gauges are populated from lease summaries (or skipped and tolerated on failure), and that labelled alert counters are exported at `0` before any event occurs. No real database is opened.

## Key elements
- **`mockedListLeaseSummaries`**: a `jest.mocked` handle on `listLeaseSummaries`. The `@infrastructure/persistence/lease` module is replaced with a mock.
- **`withReadyState(state)`**: overrides `connection.readyState` with `Object.defineProperty`, so tests can simulate a connected (`1`) or disconnected (`0`) Mongo. The comment says it is the same helper as in `dependency-health.test.ts`.
- **`standard families`**: asserts the output contains `process_uptime_seconds` (with its `# HELP` line) and `nodejs_eventloop_lag_seconds`, which the test comments label a prom-client default.
- **`job_last_success_timestamp_seconds`**:
  - When Mongo is disconnected, the lease query is not called and no series is emitted.
  - A job with `lastSuccessAt` gets a `{task="..."}` series holding epoch seconds, e.g. `1767225600`. A job that never succeeded is left out, not reported as `0`.
  - If the query rejects, the scrape still resolves with the other metrics and no series for this gauge.
- **`job_last_run_timestamp_seconds`**:
  - Same disconnected-skip and query-failure behaviour as the success gauge.
  - It reports jobs that have a `lastRunAt` but no `lastSuccessAt`, which the success gauge omits.
- **`job_stale_after_seconds`**: `setJobStaleThresholds` is called with a declared `staleAfter` (`1800`), no value (the default, `172800`), and `'none'` (`+Inf`). The test checks each resulting series.
- **`labelled alert counters`**: imports the `security-events`, `@modules/account/metrics` and `@modules/observability/audit` modules, then asserts that these counters appear with value `0`:
  - `security_events_total` for `security.api_key.revoked` and `security.metrics_token.invalid`
  - `auth_one_time_token_rejected_total{flow="email_change"}`
  - `account_export_failed_total`

## Relationships
- **`src/infrastructure/observability/metrics-registry.ts`**: the module under test. The file uses its `getPrometheusMetrics` and `setJobStaleThresholds` exports.
- **`src/infrastructure/persistence/lease.ts`**: `listLeaseSummaries` is mocked here, so the tests control which job summaries the registry sees.
- **`src/infrastructure/runtime/database.ts`**: the file overrides `readyState` on its `connection` to control whether the registry queries leases.

## Notes
- The tests rely on `readyState` being set per test. The `job_stale_after_seconds` and counter tests set it to `0`.
- The test for the zero-initialised counters depends on dynamic imports, which register the counters as a side effect of importing the modules.
- The payments module's counters are tested separately in `src/modules/payments/tests/unit/metrics-start-at-zero.test.ts`.
- Assertions on absent series use `/^name\{/m` regexes, so they match series lines and not the `# HELP` or `# TYPE` lines.
=======
Unit tests for the Prometheus scrape output produced by `getPrometheusMetrics()`. They cover the standard metric families, the job-related gauges derived from lease summaries, and the pre-initialised alert counters. The lease reader is mocked and Mongo's connection state is faked, so no database is needed.

## Key elements
- `mockedListLeaseSummaries`: `jest.mocked` handle on the mocked `listLeaseSummaries`. The `@infrastructure/persistence/lease` module is replaced wholesale with a mock.
- `withReadyState(state)`: overrides `connection.readyState` through `Object.defineProperty`. It is the same helper as in `dependency-health.test.ts`.
- **standard families**: `beforeEach` pins readyState to 0. Checks that the output contains `process_uptime_seconds` (`# HELP`) and `nodejs_eventloop_lag_seconds` (a prom-client default).
- **`job_last_success_timestamp_seconds`**:
  - When readyState is 0, the lease query is skipped and no series is emitted.
  - With readyState 1, it emits one series per job that has a `lastSuccessAt`, labelled `task`. A job that never succeeded is left out, not reported as `0`.
  - If the query rejects, the scrape still resolves and the other metrics are present.
- **`job_last_run_timestamp_seconds`**: same disconnected and failure behaviour. It also reports a job that has run but never succeeded, which the success gauge omits.
- **`job_stale_after_seconds`**: calls `setJobStaleThresholds` and checks one series per job. A declared `staleAfter` is reported as is (`1800`), a missing one gets the default `172800`, and `'none'` becomes `+Inf`.
- **labelled alert counters**: dynamically imports `security-events`, `@modules/account/metrics` and `@modules/observability/audit`. It then asserts that these counters appear at `0`:
  - `security_events_total` for the `security.api_key.revoked` and `security.metrics_token.invalid` events.
  - `auth_one_time_token_rejected_total{flow="email_change"}`.
  - `account_export_failed_total`.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: the module under test. It supplies `getPrometheusMetrics` and `setJobStaleThresholds`.
- `src/infrastructure/persistence/lease.ts`: its `listLeaseSummaries` is mocked. Tests supply the summaries (`name`, `lastSuccessAt`, `lastRunAt`) that the job gauges are built from.
- `src/infrastructure/runtime/database.ts`: supplies the shared `connection`. The tests set its `readyState` to control whether the job gauges query leases.

## Notes
- `readyState` is shared across tests. The standard-families block pins it to 0 in `beforeEach`, because otherwise the job gauges would call the unmocked lease reader.
- The `job_stale_after_seconds` and alert-counter tests set readyState to 0 themselves but do not reset the mock.
- The job-gauge blocks use `mockReset()` in `afterEach`.
- The alert-counter test depends on importing the metric-defining modules first. The test only checks the counters at `0` after those imports have registered them.
- The expected values are fixed epoch seconds for the 2026-01-01, 2026-01-02 and 2026-01-03 dates.
>>>>>>> core
