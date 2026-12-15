---
source: src/modules/zammad/tests/integration/erase-job.test.ts
source_sha256: 1adcec046839c82efd04aa335109307673502969706af7ab950f6d61d702838e
context_sha256: b01c5931c897877f71a65028359a09afe56fa2ee52dd7d97b8a51029a3aad0e3
generated_at: 2026-12-14T15:11:18.932173+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/integration/erase-job.test.ts

## Purpose
Integration tests for the Zammad erase job, exercised through its public entry points. A hard account deletion writes an erase-job row inside the erasure transaction. The leased sweep (`sweep:zammad-erasures`, the job the cron runs) then files Zammad's deletion task and follows it to `completed`. The tests cover every task state and the rule that only a verified address is ever looked up in Zammad.

## Key elements
- `setupTestDb()` / `useZammad()`: DB setup and the per-case Zammad stub, accessed as `zammad()`.
- `beforeEach`: calls `markGroupsVerified(new Date())` so Zammad counts as "set up here" and verified addresses are looked up. It also mocks `logger.error` and `logger.warn`. `afterEach` restores the mocks.
- `jobState()`: returns the `state` of the single erase job.
- `runSweep()`: finds `sweep:zammad-erasures` in `zammadJobs` and runs it. It throws if the job is not declared.
- `taskRequests()`: the stub's recorded `POST /data_privacy_tasks` requests.
- `eraseMapped(zammadUserId, email?)`: creates a verified user, maps it to a Zammad customer with `upsertCustomer`, adds that user to the stub, and calls `eraseAccount`.
- Test groups:
  - **row the erasure writes**: the row carries `email` and `targets` only for a verified address or mapped customer. No row is written if Zammad was never set up, or for an unverified account that was never a customer. With setup done but `NODE_ZAMMAD_URL` unset, the row is still queued (`emailResolved: false`).
  - **completed**: files a task, follows it, drops the address, and sets `expireAt` to `completedAt` plus `erasureLedgerRetentionMs()`. It also deletes a pre-account customer found by the verified address, and never looks up an unverified address.
  - **a task that is still in process**: the sweep follows the existing task rather than filing another. It also covers the `zammad_erase_oldest_pending_seconds` gauge going above 3600 s.
  - **failed**: the job is parked with its address kept, and the `zammad_erase_jobs_failed` gauge is raised.
  - **already queued**: adopts an existing Zammad task (`taskId`) instead of filing a new one.
  - **user gone**: a customer Zammad no longer has counts as done.
  - **Zammad down**: the job stays `pending`, `attempts` is 1, and `nextAttemptAt` is in the future.

## Relationships
- `../../jobs` (`zammadJobs`): the sweep under test is looked up by name and run.
- `../../model`: `zammadEraseJobModel` is read, and its `nextAttemptAt` and `createdAt` are backdated, to inspect and drive jobs. `zammadSetupModel` is cleared to simulate Zammad never being set up.
- `../../repository`: `upsertCustomer` creates the customer mapping, and `markGroupsVerified` sets the setup marker.
- `../harness`: supplies `useZammad` (the Zammad API stub) and `eraseAccount`.
- `@modules/users/tests/factories`: `createUser` creates users.
- `@modules/account`: `erasureLedgerRetentionMs` gives the expected `expireAt` offset.
- `@infrastructure/observability/metrics-registry`: the gauges `zammad_erase_oldest_pending_seconds` and `zammad_erase_jobs_failed` are read from it.
- `@infrastructure/adapters/logger`: `error` and `warn` are spied on and mocked.
- `@tests/setup-test-db` and `@tests/environment`: `setupTestDb` sets up the DB, and `setEnvironment` overrides env vars such as `NODE_ZAMMAD_URL`.

## Notes
- The tests never file or perform a deletion for a non-customer, such as an Agent. If an Agent shares the verified address, the customer is erased, the Agent is left alone, and the job is parked as `failed`. A mapped non-customer also parks the job with no task filed.
- The log assertions require that the address does not appear in logged output (only ids and role names).
- Multi-pass tests reset `nextAttemptAt` to `new Date(0)` so the next `runSweep()` picks the job up again.
- `createdAt` is immutable through the model, so the stuck-gauge test backdates it through the raw `collection`.
