---
source: src/modules/observability/tests/unit/metrics-overview.test.ts
source_sha256: bb839234cfa4517479b129b6032dd6c546ad969779a87a372b763b165f60d294
context_sha256: f09074b41985d5cfec2b25752790ae7d0f62f8af20b1508562dd56ef283c6a8a
generated_at: 2026-12-14T13:16:30.271582+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/unit/metrics-overview.test.ts

## Purpose
Unit tests for `GET /observability/metrics/overview`, checking that the domain rows in the response carry real numbers. The controller looks up each counter by metric name on the shared prom registry and doesn't import `account` directly. A renamed metric or an unregistered module would therefore silently read as zero. The file has one test per wired row that increments the real counter. It also tests the absent-counter path, which is the state a deleted module leaves behind.

## Key elements
- **Imports `metricsRegistry`** from the infrastructure metrics registry. It is used in the absent-counter test.
- **Imports `counter`, `histogram`, `runOverview`** from `./metrics-overview.support`. The names suggest helpers that fetch a metric by name and run the overview call. Their implementations are not in this file.
- **Side-effect imports** of `@modules/account/module` and `@infrastructure/persistence/command-metrics`. They load manifests, not counters. Importing a manifest pulls in its routes, controllers and `metrics.ts`, which registers the counters on the shared registry.
- **`jest.mock('@infrastructure/http/response')`** replaces `successResponse` and `rejectResponse` with `jest.fn()`. `beforeEach` calls `jest.clearAllMocks()`.
- **Tests** (all use a before/after delta on the overview result):
  - Login: `auth_login_total` with `status` `success` (+2) and `failure` (+3) maps to `auth.loginSuccess` and `auth.loginFailure`.
  - Signup: `auth_signup_total` with `status: success` (+1) maps to `auth.signupSuccess`.
  - Database: `db_client_operation_duration_seconds` observations map to `database.queriesTotal` and `database.errorsTotal`. Three observations are made, one of them with `outcome: 'error'`. The test expects the totals to rise by 3 and 1.
  - Absent counter: `auth_signup_total` is removed from the registry, and `auth.signupSuccess` is expected to be `0` with no throw.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies the shared `metricsRegistry`. The last test uses `getSingleMetric`, `removeSingleMetric` and `registerMetric` on it.
- `src/modules/account/module.ts`: imported only for its side effect. Loading it registers the account auth counters (login and signup).
- `src/infrastructure/persistence/command-metrics.ts`: imported only for its side effect. Loading it registers the DB command duration histogram.
- `src/modules/observability/tests/unit/metrics-overview.support.ts`: provides `counter`, `histogram` and `runOverview`.

## Notes
- The spec deliberately avoids naming other modules' internals. It loads manifests only, which is the same boundary the controller respects, so the spec can survive a domain being deleted.
- The registry is process-global. The absent-counter test re-registers the removed metric afterwards so that later suites see the same instance.
- Assertions are relative to a "before" snapshot rather than absolute values. This is because counters persist across tests in the shared registry.
