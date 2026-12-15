---
source: scripts/ops/prepare-job.ts
generated_at: 2026-12-14T10:27:15.975579+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/prepare-job.ts

## Purpose
Holds the two shared pieces of a scheduled job's lifecycle: what gets installed before the job runs, and how the work step is executed. `run-job.ts` and the integration tests that drive a job through the runner's own path both use it. Every job boots like the app does, so a mail built in cron reads like one built in the web process. There is no per-job opt-in.

## Key elements
- **`prepareJob()`**: calls `registerModules(enabledModules)` to install every module's event subscriptions. It then returns `bootRendering()`, which installs translations, mail templates and the admin copy overlay. It needs the database, because the overlay is read from it. Jobs declared `connectFirst: false` skip it.
- **`runJobWork(job)`**: runs `job.run()` and then `settleOutboxNudges()`, so listeners and the mail they build finish before connections close.
  - If the job has no `lease`, it runs plainly.
  - If it has one, it runs inside `withLease(job.name, job.lease.ttlMs, ...)`, with the settle step inside the lease.
  - If the lease is already held, it logs `"<name> skipped: another holder already has the lease."` via `logger.info`.

## Relationships
- `scripts/ops/run-job.ts`: the runner that uses these helpers.
- `@kernel/registry`: supplies `registerModules` and the `JobDeclaration` type (`name`, `run`, `lease`).
- `src/modules.ts`: supplies `enabledModules`.
- `src/app/boot-rendering.ts`: supplies `bootRendering`.
- `@kernel/outbox`: supplies `settleOutboxNudges`.
- `@infrastructure/persistence/lease`: supplies `withLease`.
- `@infrastructure/adapters/logger`: used to log skipped runs.
- The integration tests for the outbox sweep, payment effects, task overdue and webhook retry jobs (`tests/integration/ops-*-job*.test.ts`) drive jobs through this shared path.

## Notes
- `registerModules` is deliberately not left to each job. The header says a list a job must remember to fill has been under-filled three times.
- The outbox relay refuses to run with no event subscriptions registered, so `prepareJob` has to run first.
- `withLease` returns `undefined` for a skipped run, and a job's own result is often `undefined` too. The code therefore wraps the run as `run().then(() => true)` and treats only `undefined` as "skipped".
