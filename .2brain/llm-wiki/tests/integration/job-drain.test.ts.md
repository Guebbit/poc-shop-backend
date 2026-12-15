---
source: tests/integration/job-drain.test.ts
source_sha256: bec284b40e1c2ec2e569d2ae5af49a8751eab52e20dc9809b920324f05658a6e
context_sha256: fc6e84b1f698b12d4beebab3d310254ba0681aa7722230d03bbf655bbc620c82
generated_at: 2026-12-14T15:39:00.226113+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/job-drain.test.ts

## Purpose
Integration tests for the durable fallback job queue, run against a real test database with no broker involved. They check that a held job is claimed, run through the same handler and schema as a broker delivery, and ends up removed, retried or parked. They also check which rows a drain loop may claim and what a failure does to the row.

## Key elements
- `consumer(queue, outcome, kind)`: builds a stand-in `DrainConsumer` with a shared zod `payloadSchema` (`{ n: number }`). Its handler records payloads in the `ran` array. `outcome` is `true` (done), `false` (refuse) or an `Error` (throw). `kind` defaults to `'external'`.
- `withSweep(fn)`: a consumer for `worker.webhook.deliver` that declares a `fallbackSweep`.
- `until(done)`: polls the database every 20 ms, up to 150 times, and throws if the condition never holds.
- `deferred()`: returns a `gate` promise and a `release` function, so a case can hold a handler open by hand.
- `deadLettered(queue)`: reads the `queueJobsDeadLetteredTotal` metric for one channel.
- `queueStateMock`: a mock of the queue adapter's `queueState()`, defaulting to `'ready'`. Cases set it to `'unavailable'` to simulate the broker being down.
- Test groups:
  - **a held job**: runs and is removed. An invalid payload or a handler refusal parks it (status `dead`). A handler throw puts it back as `pending` with `attempts` incremented, `lastError` kept and `nextAttemptAt` in the future.
  - **which rows a loop may claim**: never a dead row, a not-yet-due row, or a row under a live lease. A row whose lease has lapsed is taken over.
  - **a job that outlasts its lease**: while a slow handler runs, the lease is renewed, so another claim attempt on the same channel gets no row.
  - **parking**: a job parked after its last attempt increments the dead-letter metric by channel and gets an `expiresAt` date.
  - **the urgent mail loop**: `worker.email.urgent` drains while the shared loop is stuck on a slow `worker.email.send` handler.
  - **which jobs a role takes**: a `'standard'` role leaves a `'heavy'` channel alone.
  - **the fallback sweep**: runs while the queue state is `'unavailable'`, does not run while it is `'ready'`, and does not run on the `'heavy'` role for the webhook channel.

## Relationships
- `src/infrastructure/adapters/job-drain.ts`: the unit under test. It provides `startJobDrain`, `stopJobDrain` and the `DrainConsumer` type. `afterEach` calls `stopJobDrain(1000)`.
- `src/infrastructure/persistence/job-store.ts`: provides `holdJob`, `claimNextJob` and `jobModel`, used to seed and inspect rows. `CLAIM_LEASE_MS` is mocked to 300 ms.
- `src/infrastructure/adapters/job-kinds.ts`: supplies the `JobKind` type that decides which role takes a consumer's work.
- `src/infrastructure/observability/metrics-queue.ts`: supplies `queueJobsDeadLetteredTotal`, which the parking test reads.
- `src/infrastructure/adapters/queue`: only `queueState` is mocked, and the rest of the module is kept real. It is not in the neighbor list.
- `tests/support/setup-test-db.ts`: `setupTestDb()` provides the real database.
- `tests/support/environment.ts`: `setEnvironment` sets `NODE_QUEUE_MAX_ATTEMPTS=2` and `NODE_QUEUE_RETRY_DELAY_SECONDS=1` before each test.
- `src/app/workers.ts`: no usage of it is visible in the portion of the file shown.

## Notes
- The lease is shortened to 300 ms so lease-related cases finish quickly. The real lease is a minute and renewal runs every third of it.
- Several negative cases (nothing claimed, sweep not run) wait a fixed 100–150 ms rather than polling, so they check only that nothing happens in that window.
- The ordinary retry delay and attempt limit come from the broker's `NODE_QUEUE_*` settings. The parking test seeds a row with `attempts: 1` so the next failure is the last allowed.
- The file's comments say a parked row is kept for a week and then removed by Mongo, via `expiresAt`.
