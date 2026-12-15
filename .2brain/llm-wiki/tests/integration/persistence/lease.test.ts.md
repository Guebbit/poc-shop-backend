---
source: tests/integration/persistence/lease.test.ts
source_sha256: 0160587c86baf83e7a4548663430170a4dd25b8b18d15b1874e08d5bc84b56ab
context_sha256: 1494f1630e0b14394b3cbcfe3d70ea4bc4fe7c7e426afb6f0b2bf2b8e77a64cf
generated_at: 2026-12-14T15:46:16.510681+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/lease.test.ts

## Purpose
Integration tests for the Mongo-backed lease in `@infrastructure/persistence/lease`, run against a real database through `setupTestDb`, not a mock. They check the properties a scaled-up cron container needs: only one runner at a time, an expired lease can be re-acquired, a throwing job releases its lease immediately, and losing a contested acquisition resolves `undefined` instead of rejecting. They also cover the job-health helpers built on the same collection. The file's header points to `docs/reference/ops.md#scheduled-jobs`.

## Key elements
- `setupTestDb()`: called once at module level to provide the real Mongo connection.
- `describe('withLease')`:
  - Two callers contend for a held lease. The first body is kept open until the test releases it, so the second attempt really overlaps. The second caller's body never runs and it resolves `undefined`.
  - Two truly concurrent callers race the very first insert for a name via `Promise.all`. Exactly one body runs and exactly one result is defined.
  - A lease that has expired, or was released, can be re-acquired.
  - A throwing body rejects with the original error, releases the lease at once instead of waiting out `ttlMs`, and leaves `lastError` undefined on the stored doc in that case.
  - `lastError` is recorded on a throw and `lastSuccessAt` on a clean run, on the same document. A clean run clears the old `lastError`.
  - An existing unexpired lease document (`owner: 'holder-a'`) is left untouched when a caller loses.
- `describe('recordJobOutcome')`:
  - It creates an already-expired row for a job that has never taken a lease.
  - It records `lastError` on failure, and a later success clears it.
  - It does not overwrite an existing `owner`, because `$setOnInsert` only applies to a new row.
- `describe('listLeaseSummaries')`: `lastRunAt` is reported even for a job that has never succeeded, and that job has no `lastSuccessAt`.
- `describe('listLeaseSummaries — staleness')`: a row untouched for about 400 days must still be reported. The test creates it with `leaseModel.create` and then uses `updateOne`. The visible content ends partway through this test.
- `MINUTE_MS`: a 60-second TTL, long enough that nothing expires by accident.

## Relationships
- `src/infrastructure/persistence/lease.ts`: the code under test. The file imports `leaseModel`, `withLease`, `recordJobOutcome` and `listLeaseSummaries`. It uses `leaseModel` directly to check stored documents and to seed rows with `create`.
- `tests/support/setup-test-db.ts`: imported as `@tests/setup-test-db`. It provides the real database setup.
- `tests/support/eventually.ts`: imported as `@tests/eventually`. It polls until the first lease document exists, so the contention test knows the first acquisition has landed.

## Notes
- Each test uses its own lease name with the `scheduled-jobs-test.` prefix, so cases don't interfere with each other.
- Release is modelled by stamping `expiresAt` with the epoch (lease.ts's `RELEASED`). That is why a re-acquire right after a run needs no waiting.
- `recordJobOutcome` rows must be created already-expired. `withLease` matches `expiresAt < now`, so an outcome-only row must never block a real acquisition.
- The test comments say lease rows have no TTL index. A job that stopped running must stay visible as stale, because the alert on `job_last_success_timestamp_seconds` reads from these rows.
- A comment says `timestamps: false` stops Mongoose from stamping `updatedAt` over an old value in the staleness test.
