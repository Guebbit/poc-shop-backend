---
source: tests/cross-cutting/scheduled-jobs.test.ts
source_sha256: 52fa23440e83f4106b00633f250a407c1b741afe484e74ac1b93f11fada8f8f4
context_sha256: 80bc67435f94acd564aae7403eba655f5fd67cbb5f1c4cf4a3c09d72ca06741e
generated_at: 2026-12-14T15:29:08.461409+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/scheduled-jobs.test.ts

## Purpose
A guard test that checks every scheduled job is declared once (on a module manifest or in `src/app/jobs.ts`) and is well-formed. `docker/crontab` and the ops jobs table are generated from these declarations (`npm run regenerate`, enforced by `npm run check`), so this test verifies the declarations obey the rules the generators assume. It also checks that the job runner ships in the production image. See `docs/reference/ops.md#scheduled-jobs`.

## Key elements
- `JOBS`: `[...appJobs, ...resolveJobs(enabledModules)]`, every job in crontab order.
- **"the declared jobs" suite**:
  - Canary: at least 8 jobs must be found, so an empty list signals that the registry moved rather than that everything agreed.
  - Job names are unique.
  - Per-job check: the name matches `^(?:reap|sweep):[\w-]+$`, `schedule` passes `looksLikeCron`, and `summary` is longer than 10 characters.
  - Any job whose schedule is not the daily shape `<minute> <hour> * * *` must define `staleAfter`. The default 48 h `ScheduledJobStale` threshold would otherwise page days late, or never in time for frequent sweeps.
  - Any `lease` must have `ttlMs > 0`.
- **"every scheduled job ships in the production image" suite**:
  - `package.json` `scripts.job` must equal `tsx scripts/ops/run-job.ts`.
  - `docker/crontab` must have at least one non-comment, non-blank entry. No entry may mention `npm`, and the crontab must contain `node --import tsx scripts/ops/run-job.ts`.

## Relationships
- `src/app/jobs.ts`: provides `appJobs`, the jobs no module owns.
- `src/kernel/registry.ts`: provides `resolveJobs`, which collects module-declared jobs.
- `src/modules.ts`: provides `enabledModules`, the input to `resolveJobs`.
- `scripts/docs/jobs-render.ts`: provides `looksLikeCron`, the schedule shape check.
- `tests/support/paths.ts`: provides `REPO_ROOT`, imported as `@tests/paths`, used to locate the files the image checks read.

## Notes
- The daily-shape check is a regex, not a cron parser.
- The test reads `package.json` and `docker/crontab` directly from disk under `REPO_ROOT`.
- The runner must live under `scripts/ops/` because the production image copies that folder whole and, apart from `scripts/db/`, no other script folder.
- The image has no npm, so cron entries must call `node --import tsx` directly rather than `npm run job`.
- The canary floor of 8 is the core-only count: the jobs no module owns plus those from `account`, `users`, `tasks` (overdue sweep) and `webhooks`.
