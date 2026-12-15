---
source: src/modules/users/metrics.ts
source_sha256: bf13fee8634be56ae963e0a379ba986b2c2a2801691b1e921a3779e0f44be12d
context_sha256: f3b656709e5077102f03deeaa9399b42eaa4c23a2cbd6eca20bd8b090c701f5a
generated_at: 2026-12-14T14:35:37.034410+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/metrics.ts

## Purpose
Defines the users module's Prometheus counter and registers it on the shared `metricsRegistry`. It exists to feed the `UserPhoneUnreadable` alert (configured in `./alerts.yaml`). Background is documented in `docs/modules/users.md#a-phone-that-cannot-be-read`.

## Key elements
- `usersPhoneUnreadableTotal`: a `prom-client` `Counter` named `users_phone_unreadable_total`. It counts stored phone numbers that could not be decrypted when an account was read.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, the registry this counter is registered on (`registers: [metricsRegistry]`).
- `src/modules/users/presenter.ts` and `src/modules/users/tests/unit/presenter.test.ts`: graph neighbors, presumably the counter's consumers (the presenter increments it; the test covers that). This file does not import either, and their code is not shown here, so check them to confirm.

## Notes
- The counter has no labels. The affected person is identified in the log line, never in a metric series.
- Because the counter has no labels, it is exported at zero from startup. This lets `increase()` register the first occurrence, which the alert relies on.
