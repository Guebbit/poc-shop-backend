---
source: src/modules/payments/tests/unit/metrics-start-at-zero.test.ts
source_sha256: 0dc97932ec37d77c5107b28a9731c6268965d4945a383dcb2832b4c40f8c99da
context_sha256: f64485daa3a1c3fbb3a9e91284c771fd7e0d458eb8c4b664d8483d28c0c91b85
generated_at: 2026-12-14T13:47:31.564131+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/unit/metrics-start-at-zero.test.ts

## Purpose
A unit test verifying that the payments module's alert counters are registered at boot with a value of 0. This lets an `increase()` alert see the first event after a process restart. The kernel's own counters are tested separately in `tests/unit/infrastructure/observability/metrics-registry.test.ts`.

## Key elements
- `withReadyState(state)`: helper that uses `Object.defineProperty` to override `connection.readyState` (configurable), so no real database is opened.
- `describe('the payments alert counters')` with one test, which:
  - Dynamically imports `@modules/payments/metrics` and `@modules/payments/audit` so their counters register.
  - Sets the ready state to `0`.
  - Calls `getPrometheusMetrics()` and matches the output with multiline regexes. Each expected line has the value `0`:
    - `security_events_total{event="security.payment_webhook.invalid_signature"}`
    - `payment_amount_mismatch_total{field="amount"}`
    - `payment_webhook_dropped_total{reason="unreadable"}`

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: provides `getPrometheusMetrics`, which produces the metrics text that the test asserts on.
- `src/infrastructure/runtime/database.ts`: provides `connection`, whose `readyState` the test overrides. The test does this so the metrics call runs without a live database.
- The payments `metrics` and `audit` modules are imported for their side effects, which register the counters.

## Notes
- The imports of `metrics` and `audit` are dynamic and happen inside the test, so registration happens at that point.
- The `security_events_total` event is registered from the module's own `audit.ts`, not named in the kernel (per the inline comment).
- `readyState` is overridden on the shared `connection` and is not restored in this file.
