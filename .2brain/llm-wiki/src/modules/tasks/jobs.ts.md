---
source: src/modules/tasks/jobs.ts
source_sha256: d3a39a4632a0f341909f87ac5c00518e09aab8be8abf6a7d5046fb979df64c95
context_sha256: 1c1e7306b0b4798abc6c837c7cc1e9a4f292af6a32874ef2fe354e480627c9a3
generated_at: 2026-12-14T14:23:19.807418+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/jobs.ts

## Purpose
Declares the scheduled job owned by the `tasks` module: a sweep that sends overdue and due-soon task reminders. It exports the job declaration so the kernel registry can schedule it. The module doc points to `docs/reference/ops.md#scheduled-jobs`.

## Key elements
- `tasksJobs` — a readonly `JobDeclaration[]` with a single entry.
  - Spreads `tasksJobData.sweepTasksOverdue` from `./jobs.generated`, which supplies the job's generated declaration data.
  - `run` calls `taskService.remindOverdue()` and `taskService.remindDueSoon()` concurrently with `Promise.all`. It then logs `'Task reminder sweep done.'` through `logger.info` with the `overdue` and `dueSoon` results.
  - `lease: { ttlMs: 30 * MINUTE_MS }` allows one sweep at a time.

## Relationships
- `src/kernel/registry.ts` — provides the `JobDeclaration` type that `tasksJobs` conforms to.
- `src/modules/tasks/services/index.ts` — provides `taskService`, whose `remindOverdue` and `remindDueSoon` methods do the work.
- `src/infrastructure/adapters/logger.ts` — provides `logger`, used to log the sweep result.
- `src/domain-primitives/time.ts` — provides `MINUTE_MS`, used for the lease TTL.
- `src/modules/tasks/module.ts` — a graph neighbor. This file does not import it, so the link is presumably that the module wires in `tasksJobs`, but that is not visible here.
- `tests/integration/ops-task-overdue-job.test.ts` — an integration test related to this job.

## Notes
- The job's name and schedule come from the generated `jobs.generated` data, not from this file.
- The two passes run in one job because a task is either due soon or overdue, never both (per the inline comment).
- The 30-minute lease ensures only one sweep runs at a time. The source comment says a sweep that outruns its day would only re-claim nothing.
