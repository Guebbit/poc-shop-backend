---
source: tests/integration/job-store.test.ts
source_sha256: ece95ec6bdaf507cca8af99f3ce1a988738a198020e399c0ddc2e31bc27c5e8f
context_sha256: a5bc93b6ace395422aec3dffb5e39710dc4e2908dc56acfa3031db4b0fc85aac
generated_at: 2026-12-14T15:39:11.257445+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/job-store.test.ts

## Purpose
Integration tests for the fallback queue's persisted job rows and the Prometheus-style gauges computed over them. It checks that a held job has no TTL, that a dead (parked) job does get one, and that the held-jobs gauges report what the `HeldJobsStuck` alert depends on.

## Key elements
- `valueOf(gauge, channel)` — local helper that reads the gauge and returns the value for the given `channel` label, or `undefined` if the gauge reports nothing for it.
- `describe('a held job')`
  - A held job is stored with `status: 'pending'` and no `expiresAt`, so it is never silently dropped.
  - Once `parkJob(row, 'refused')` is called, `status` becomes `'dead'` and `expiresAt` is about 7 days out (asserted between 6.9 and 7.1 days).
- `describe('the held-jobs gauges')`
  - `queueHeldJobsGauge` counts pending rows per channel. The test expects 2 for `worker.email.urgent` and 1 for `worker.image.digest`.
  - `queueHeldJobsOldestAgeGauge` reports the age of the oldest pending row on a channel. The test expects roughly 590–620 seconds for a row created 10 minutes ago; the newer row on the same channel does not affect it.
  - A dead row is not counted as held, and a channel with nothing held is dropped from both gauges (`valueOf` returns `undefined`).

## Relationships
- `src/infrastructure/persistence/job-store.ts` — the code under test. The tests use `holdJob`, `parkJob` and `jobModel` (a Mongoose model, queried with `findOne().lean()`).
- `src/infrastructure/observability/metrics-queue.ts` — provides `queueHeldJobsGauge` and `queueHeldJobsOldestAgeGauge`, whose values are read in the tests.
- `tests/support/setup-test-db.ts` — `setupTestDb()` is called at module level to prepare the test database. It is imported via the `@tests/setup-test-db` alias.

## Notes
- The age test inserts a backdated row directly through the model's underlying collection. This bypasses the model so `createdAt` and `nextAttemptAt` can be set to the past.
- The age assertion uses a tolerance window (590–620) rather than an exact value, because the gauge is computed against the current time.
- The gauges are read live from the stored rows; the tests never update the gauges explicitly.
