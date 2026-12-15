---
source: src/infrastructure/persistence/lease.ts
source_sha256: d6597d0d33132dbb2b34218d741096ae81e637f3840a406414fcf102b49eb509
context_sha256: 425bdc84baf43ee9e11dc8dc81f5160cc75f1960939df86d8953eeabbea4b0f9
generated_at: 2026-12-14T11:12:13.912831+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/lease.ts

## Purpose
A Mongo-backed mutual-exclusion lease. One atomic upsert decides which process runs a periodic job, so a scaled-up cron container cannot run the same job twice in one window. It also stores each job's last success and last error, which health reporting reads. The module chose Mongo over Redis because the collection is durable and the lock lives in the same store as the work it guards.

## Key elements
- `LeaseDocument` / `LeaseModel`: document type for one lease per job. `_id` is the job name. Fields are `owner`, `expiresAt`, `lastSuccessAt?`, `lastError?`, plus Mongoose `createdAt`/`updatedAt`.
- `leaseModel`: Mongoose model `Lease`, stored in the `leases` collection. Timestamps are enabled and there is no TTL index.
- `LeaseSummary`: `{ name, lastSuccessAt?, lastRunAt?, lastError? }`. `lastRunAt` is the row's `updatedAt`.
- `listLeaseSummaries()`: returns every lease row sorted by `_id`, projected to `LeaseSummary`.
- `withLease(name, ttlMs, run)`: the main entry point.
  - It acquires the lease with a random UUID token and runs `run` only if it won.
  - It returns `undefined` without running when another holder has the lease.
  - It releases the lease after `run` succeeds or throws. A throw from `run` is rethrown unchanged.
- `recordJobOutcome(name, outcome)`: upserts a job's success or failure onto its row without taking a lease. New rows get `owner: 'none'` and an already-expired `expiresAt`, set only on insert.
- Internal `acquireLease`: one `findOneAndUpdate` upsert. It matches when the lease is missing, expired (`expiresAt < now`), or already owned by the same token. A duplicate-key error (`isDuplicateKey`) is treated as "someone else has it" and returns `false`. Other errors are rethrown.
- Internal `releaseLease`: filters on `{ _id, owner: token }`. It sets `expiresAt` to `RELEASED` and records either `lastSuccessAt` (clearing `lastError`) or `lastError`.
- `RELEASED`: `new Date(0)`, the value that marks a lease as released.

## Relationships
- `src/infrastructure/persistence/mongo-errors.ts`: supplies `isDuplicateKey`, which `acquireLease` uses to detect lost races.
- `src/infrastructure/adapters/logger.ts`: `releaseLease` and `recordJobOutcome` log a warning on failure instead of throwing.
- `scripts/run-script.ts`: calls `recordJobOutcome` for every crontab job, whether or not it is lease-guarded. `scripts/ops/prepare-job.ts` is also listed as a neighbor.
- `src/modules/observability/services/job-health.ts`: reads lease summaries for `GET /observability/health`.
- `src/infrastructure/observability/metrics-registry.ts`: exports `job_last_success_timestamp_seconds` and `job_last_run_timestamp_seconds` from this data.
- Tests: `tests/integration/persistence/lease.test.ts` covers the lease. `tests/integration/persistence/command-metrics.test.ts`, `tests/unit/scripts/run-script.test.ts`, `tests/unit/infrastructure/observability/metrics-registry.test.ts` and `src/modules/observability/tests/contract/api.contract.test.ts` sit nearby in the graph.
- External: `@guebbit/js-toolkit` supplies `extractErrorMessage`, with `String(error)` as the fallback.

## Notes
- **No fencing.** A lease can expire mid-run, so two holders may briefly coexist. The repo relies on every lease-guarded job being idempotent instead.
- **Duplicate-key handling.** E11000 covers both a contended first insert and a non-expired lease held by a different token, because the upsert's insert collides with the existing `_id`. Both mean "not acquired".
- **Why the epoch.** Release uses `new Date(0)` instead of "now". `acquireLease` uses a strict `$lt`, so a release stamped in the same millisecond as the next acquisition could lose that race.
- **Release failures.** They are swallowed and logged, and the lease then expires naturally after `ttlMs`. This keeps a failed release from replacing the job's real outcome.
- **No TTL index.** Rows persist until deleted by hand. A retired job therefore stays visible as stale, and staleness alerts keep firing.
- **No registry.** There is no list of expected job names. Only jobs that have acquired a lease or recorded an outcome appear in summaries.
- **Mutation testing.** The warning-log blocks are wrapped in `Stryker disable` comments.
