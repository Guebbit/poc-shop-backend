---
source: shared/rules/jobs.yaml
source_sha256: 82d1151a376a62a965c8ac398bb665c0df590c813dd2c8d59c617f96e1510962
context_sha256: 270fa87b0a20afb4e1689824dc3a36082794db543f1c91cc06d3bb43497e0566
generated_at: 2026-12-14T10:39:57.978354+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/jobs.yaml

## Purpose
Declares, as data, the kernel's scheduled jobs that belong to no module. A module's own jobs live in its `module.yaml` under `jobs:` with the same fields. The file is not read at boot. `npm run regenerate` turns it into generated TypeScript for the jobs and, together with module jobs, into `docker/crontab`. What each job runs, its lease and what it needs booted stay in code.

## Key elements
Each entry under `jobs:` is keyed by the handle the generated TypeScript exports it under (by convention the camelCase of `name`).

- `reapQuarantine` (`reap:quarantine`): runs `0 2 * * *`. Deletes quarantined upload files past their retention window.
- `reapOrphanedImages` (`reap:orphaned-images`): runs `3 2 * * *`. Deletes a stored image or thumbnail that no document names, once it is over an hour old.
- `sweepOutbox` (`sweep:outbox`): runs every minute (`* * * * *`), with `staleAfter: 1800`. Publishes every due outbox event. It is the backstop for the writer's own after-commit nudge, so it only carries what a crash or a retry backoff left behind.

Fields: `name`, `schedule` (cron, UTC), `summary`, and optional `staleAfter`.

## Relationships
- `src/modules/account/module.ts` is the only listed graph neighbor. The file content shows no direct reference to it. The header only says that module jobs are declared in each module's own manifest rather than here.

## Notes
- Edit this file, then run `npm run regenerate`. The generated outputs are not hand-edited.
- `staleAfter` is the number of seconds without a success before the stale-job alerts fire. The default is 2 days, and `none` opts out.
- A job that does not run daily should declare `staleAfter` as more than its lease plus two intervals.
- Schedules are in UTC.
