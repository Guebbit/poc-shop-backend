---
source: src/modules/payments/tests/unit/metrics-start-at-zero.test.ts
source_sha256: b16182653d531754028fb8f4c05795ab3a3796693e9df68e0238c23db004d7e1
context_sha256: 776c0ad6c11aca9680c9ca215751f122944b358c9ecdcb08027fe25fc4b0bfa7
generated_at: 2026-12-19T12:03:49.990141+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/unit/metrics-start-at-zero.test.ts

## Purpose
A Jest unit test checking that the payments module's alert counters are registered at boot with a value of 0. This lets an `increase()` alert see the first event after a process restart. The kernel's own counters are tested elsewhere, in `tests/unit/infrastructure/observability/metrics-registry.test.ts`.

## Key elements
- `withReadyState(state)`: helper that uses `Object.defineProperty` to override `connection.readyState`. The property is configurable, and no database is opened.
- `describe('the payments alert counters')` with one test, `start at 0, so an increase() alert sees the first event after a restart`:
  - Dynamically imports `@modules/payments/metrics` and `@modules/payments/audit` so their counters register.
  - Stubs `paymentRepository.countStaleInFlight` to resolve `0`. The stuck-payments gauge reads Mongo at scrape time.
  - Sets `readyState` to `0`.
  - Calls `getPrometheusMetrics()` and asserts, with multiline regexes, that these series are present at `0`:
    - `security_events_total{event="security.payment_webhook.invalid_signature"}`
    - `payment_amount_mismatch_total{field="amount"}`
    - `payment_webhook_dropped_total{reason="unreadable"}`
    - `payment_unknown_succeeded_total`

## Relationships
- `metrics-registry.ts`: supplies `getPrometheusMetrics()`, whose text output is asserted on.
- `database.ts`: supplies `connection`, whose `readyState` is overridden so the scrape runs without a real database.
- `repository.ts`: supplies `paymentRepository`, whose `countStaleInFlight` is mocked so the gauge doesn't hit Mongo.
- `@modules/payments/metrics` and `@modules/payments/audit` aren't listed as graph neighbors. They are imported for their registration side effects.

## Notes
- The modules under test are imported inside the test, not at the top of the file. Their counters are registered at import time.
- The `security_events_total` series is registered from the module's own `audit.ts`. The kernel doesn't name module-specific attack actions.
- The `jest.spyOn` mock and the `readyState` override are not restored in this file.
