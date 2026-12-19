---
source: tests/cross-cutting/scheduled-jobs.test.ts
generated_at: 2026-12-19T12:33:35.560213+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/scheduled-jobs.test.ts

## Purpose
A guard test that every scheduled job is declared once (on a module manifest or in `src/app/jobs.ts`) and is well-formed. `docker/crontab` and the ops jobs table are generated from those declarations (`npm run regenerate`, checked by `npm run check:contracts`). The test therefore checks that the declarations obey the rules the generators assume. It also checks that the job runner ships in the production image. It references `docs/reference/ops.md#scheduled-jobs`.

## Key elements
- `JOBS`: `[...appJobs, ...resolveJobs(enabledModules)]`, the full job list in crontab order.
- **"the declared jobs" suite**:
  - Canary: expects at least 8 jobs, so an empty list means the registry moved rather than that everything agreed.
  - Unique names: each job name appears once.
  - Per-job shape (`it.each`): the name matches `/^(?:reap|sweep):[\w-]+$/`, `looksLikeCron(schedule)` is true, and `summary` is longer than 10 characters.
  - Non-daily jobs: any job whose schedule isn't `<minute> <hour> * * *` must define `staleAfter`. The reason given is that the 48 h default of `ScheduledJobStale` would page too late.
  - Leases: any job with a `lease` must have `ttlMs > 0`.
- **"every scheduled job ships in the production image" suite**:
  - `package.json`'s `scripts.job` must equal `tsx scripts/ops/run-job.ts`.
  - `docker/crontab` must have at least one non-comment, non-blank entry. No entry may mention `npm`, and the crontab must contain `node --import tsx scripts/ops/run-job.ts`.

## Relationships
- `src/app/jobs.ts` supplies `appJobs`, the jobs no module owns.
- `src/modules.ts` supplies `enabledModules`, which `resolveJobs` in `src/kernel/registry.ts` turns into the module-declared jobs.
- `scripts/docs/jobs-render.ts` supplies `looksLikeCron`, the cron check shared with the docs generator.
- `tests/support/paths.ts` supplies `REPO_ROOT` (imported as `@tests/paths`), used to locate the repo root for reading `package.json` and `docker/crontab`.

## Notes
- The `staleAfter` check is a shape check, not a cron parser.
- The test says the production image copies `scripts/ops/` whole and no other script folder except `scripts/db/`. That is why the runner must live under `scripts/ops/`. The image has no npm, so cron calls `node` directly.
- The canary's floor of 8 is documented as the core alone: jobs no module owns, plus those of `account`, `users`, `tasks` (overdue sweep) and `webhooks`.
