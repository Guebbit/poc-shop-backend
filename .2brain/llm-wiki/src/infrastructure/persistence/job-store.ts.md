---
source: src/infrastructure/persistence/job-store.ts
source_sha256: 3058c1254f708ce676e04aed52dbd0b4515071fa4ebe3e0b069dd0f684df8972
context_sha256: 3fb49d897d4433801aee0cdb924f451040a39627288143839a47e9a1a1a4ca77
generated_at: 2026-12-14T11:12:02.892600+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/job-store.ts

## Purpose
The durable fallback queue for jobs that cannot go to the broker because it is configured but down. Each held job is one MongoDB row (channel, payload, attempts, lease). Workers drain the rows, so a job is never dropped and never run inside a request. A held job has no TTL and stays until drained. Only `dead` rows expire, after a week. A drained row is deleted at once.

## Key elements
- `jobModel` (`Job` model, collection `jobs`) and its `JobDocument`, `JobModel` and `JobStatus` (`'pending' | 'dead'`) types. The schema has `channel`, `payload` (Mixed), `status`, `attempts`, `nextAttemptAt`, `lockedUntil`, `leaseToken`, `lastError`, `expiresAt` and `createdAt`.
- `CLAIM_LEASE_MS` (60 s): how long a claim holds a row before another worker may take it. It bounds takeover of a dead worker's job, not how long a job may run.
- `holdJob(channel, payload)`: inserts a pending job that is due immediately.
- `claimNextJob(channels, leaseMs)`: one atomic `findOneAndUpdate`. It takes the oldest due pending row, either unlocked or with an expired lease, and stamps a fresh `leaseToken` and `lockedUntil`. It returns the updated row, or `null` if none is due.
- `renewJobLease(job, leaseMs)`: extends the lease while a long handler runs.
- `completeJob(job)`: deletes the row.
- `retryJobLater(job, error, delayMs)`: increments `attempts`, pushes `nextAttemptAt` out by `delayMs`, records `lastError`, and clears the lease.
- `parkJob(job, error)`: sets the status to `dead`, records the error, sets `expiresAt` to now plus 7 days (`DEAD_TTL_MS`), and clears the lease. The row is never claimed again.
- `deleteJobsMentioning(emails, session?)`: for erasure. It scans all jobs of any status and deletes those whose payload contains one of the normalised addresses as a standalone address, then returns the deleted ids. It accepts an optional `ClientSession` so the delete commits or rolls back with the caller's transaction. Internal helpers `stringsOf` and `mentionsAddress` do the matching.

## Relationships
- `src/domain-primitives/time.ts`: supplies `DAY_MS` for the dead-job TTL.
- `src/infrastructure/persistence/serialize.ts`: `applySerialization` omits `leaseToken` from serialized output.
- `src/infrastructure/persistence/normalize-email.ts`: `normalizeEmail` normalises addresses in `deleteJobsMentioning`.
- `src/infrastructure/observability/metrics-queue.ts`: imports `setHeldJobsReader`. The module header says gauges feed the `HeldJobsStuck` alert.
- `src/infrastructure/adapters/job-drain.ts`: the workers that drain the queue use these claim, renew, complete, retry and park operations. `src/infrastructure/adapters/job-dispatch.ts` is a neighbor that does not appear in the visible code.
- `src/modules/users/services/remove.ts` and `src/modules/users/friends/account.ts`: neighbors in the erasure cascade. The docs say a module's remove service reaches mail jobs through `deleteJobsMentioning`.
- Tests: `tests/integration/job-store.test.ts`, `tests/integration/job-drain.test.ts`, `src/modules/users/tests/integration/erasure-held-jobs.test.ts` and `src/modules/account/tests/integration/erasure-ledger.test.ts`.

## Notes
- Every result write (`renewJobLease`, `completeJob`, `retryJobLater`, `parkJob`) matches on `leaseToken`. A worker whose lease lapsed and was taken over therefore changes nothing.
- Backoff is stored in `nextAttemptAt`, so no timer is needed.
- The TTL index on `expiresAt` uses `expireAfterSeconds: 0`. Held jobs have no `expiresAt`, so they never expire. Changing the index needs `npm run db:sync`.
- A compound index on `{status, channel, nextAttemptAt}` serves the claim query.
- Address matching is deliberately strict. `bob@x.com` does not match inside `abob@x.com` or `bob@x.com.au`, so other people's jobs survive. It tests each payload string separately, not the JSON text.
- `deleteJobsMentioning` scans the whole collection because `payload` is free-form. This is acceptable because the collection is small by design. Callers should log only the count and ids, never the addresses.
- Webhook deliveries keep their own rows in their module and are not copied here. Images and exports are held here.
