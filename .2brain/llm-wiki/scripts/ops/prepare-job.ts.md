---
source: scripts/ops/prepare-job.ts
source_sha256: afc7fb05b039b72f7e0c783d5e1d67b145d3f6958f4ad583f4ab92beb0cdb156
context_sha256: ebfa9ea4916f91436c97ac53cc7e719b2022508f20ab05947e35ad79447df8bc
generated_at: 2026-12-19T10:43:32.271251+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/prepare-job.ts

## Purpose
Defines what a scheduled job gets installed before it runs, and how the work step executes afterward. It is shared by `run-job.ts` and by tests that drive a job through the runner's own path. Every job boots the same way the app does, so mail built in cron reads like mail built in the web process. There is no per-job opt-in.

## Key elements
- **`prepareJob()`** registers every enabled module (`registerModules(enabledModules)`), which installs event subscriptions. It then calls `bootRendering()` to install translations, mail templates and the admin copy overlay. It returns a `Promise<void>`.
- **`runJobWork(job)`** runs `job.run()` and then `settleOutboxNudges()`.
  - If the job declares no `lease`, it runs plainly.
  - If the job has a lease, it runs inside `withLease(job.name, job.lease.ttlMs, ...)`. Settling happens inside the lease.
  - If the lease is already held, the run is skipped and logged at info level: `"<name> skipped: another holder already has the lease."`

## Relationships
- `scripts/ops/run-job.ts` and the integration tests (outbox sweep, payment effects, task overdue, webhook retry) use these helpers to run jobs the way the runner does.
- `src/kernel/registry.ts` supplies `registerModules` and the `JobDeclaration` type.
- `src/modules.ts` supplies `enabledModules`.
- `src/app/boot-rendering.ts` supplies `bootRendering`.
- `src/kernel/outbox.ts` supplies `settleOutboxNudges`.
- `src/infrastructure/persistence/lease.ts` supplies `withLease`.
- `src/infrastructure/adapters/logger.ts` supplies `logger`, used for the skipped-run message.
- `tests/unit/scripts/ops/reencrypt.test.ts` is listed as a graph neighbor, but the file itself shows no direct interaction with it.

## Notes
- `prepareJob` needs the database, because the rendering overlay is read from it. A job declared with `connectFirst: false` skips it.
- Settling outbox nudges before returning means listeners, and the mail they build, finish before the connections close.
- `withLease` returns `undefined` for a skipped run, and a job's own result is often `undefined` too. The code therefore wraps the run as `run().then(() => true)` and treats only `undefined` as "skipped".
- The module comment says the no-opt-in design exists because a list each job had to fill in was under-filled three times.
