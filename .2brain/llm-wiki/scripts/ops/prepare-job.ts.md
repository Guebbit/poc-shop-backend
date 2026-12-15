---
source: scripts/ops/prepare-job.ts
generated_at: 2026-12-15T05:59:51.397280+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/prepare-job.ts

## Purpose
Defines what a scheduled job gets installed before it runs and how its work step executes. `run-job.ts` and the integration tests that drive a job through the runner's own path share these pieces. Every job boots the way the app does, so a mail built in cron reads like one built in the web process. There is no per-job opt-in, because a list a job must remember to fill was under-filled three times.

## Key elements
- `prepareJob()` registers every enabled module (`registerModules(enabledModules)`), then calls `bootRendering()`. Registering modules installs their event subscriptions. Without them an event goes unheard, and the outbox relay refuses to run with none. `bootRendering()` installs the translations, mail templates and admin copy overlay.
- `runJobWork(job)` runs `job.run()` and then `settleOutboxNudges()`. If `job.lease` is set, the whole thing runs inside `withLease(job.name, job.lease.ttlMs, ...)`. Otherwise it runs plain.

## Relationships
- `scripts/ops/run-job.ts` is the runner that shares these helpers.
- The integration tests for the outbox sweep, payment effects, task overdue, webhook retry and webhook retry for shop jobs (`tests/integration/ops-*-job*.test.ts`) use them to run a job as the runner does.
- `@kernel/registry` supplies `registerModules` and the `JobDeclaration` type.
- `src/modules.ts` supplies `enabledModules`.
- `src/app/boot-rendering.ts` supplies `bootRendering`.
- `@kernel/outbox` supplies `settleOutboxNudges`.
- `@infrastructure/persistence/lease` supplies `withLease`.
- `@infrastructure/adapters/logger` supplies `logger`, used for the skipped-run message.
- `tests/unit/scripts/ops/reencrypt.test.ts` is a graph neighbor. Nothing in this file shows how it uses it.

## Notes
- `prepareJob` needs the database, because the overlay is read from it. A job declared with `connectFirst: false` skips it.
- `settleOutboxNudges()` runs inside the lease. Listeners, and the mail they build, finish before the connections close.
- `withLease` returns `undefined` when the run is skipped. The code wraps the result as `true` to tell "it ran" from a skip, since a job's own result is often `undefined` too. A skip logs `"<name> skipped: another holder already has the lease."` at info level and does not throw.
