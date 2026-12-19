---
source: shared/rules/jobs.yaml
generated_at: 2026-12-19T10:51:07.900097+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/jobs.yaml

## Purpose
Declares the kernel's scheduled jobs as data: the ones that belong to no module. A module's own jobs live in its own `module.yaml` under `jobs:`, using the same fields. The file is not read at boot. `npm run regenerate` uses it to write a generated TypeScript jobs file and, together with module jobs, `docker/crontab`. What each job runs, its lease and what it needs booted stay in code (`src/app/jobs.ts`).

## Key elements
Each entry under `jobs:` is keyed by the handle the generated TypeScript exports it under (by convention the camelCase of `name`). Fields are `name`, `schedule` (cron, UTC), `summary`, and optionally `staleAfter`.

- `reapQuarantine` (`reap:quarantine`): runs daily at 02:00. Deletes quarantined upload files past their retention window.
- `reapOrphanedImages` (`reap:orphaned-images`): runs daily at 02:03. Deletes a stored image or thumbnail that no document names, once it is over an hour old.
- `sweepOutbox` (`sweep:outbox`): runs every minute (`'* * * * *'`) with `staleAfter: 1800`. Publishes every due outbox event. It is the backstop for the writer's own after-commit nudge, so it only carries events a crash or retry backoff left behind.

## Relationships
- `src/modules/account/module.ts` and `shared/rules/metrics.yaml` are graph neighbors. Nothing in this file references either one directly.
- Module-owned jobs are declared in each module's own `module.yaml`, not here.

## Notes
- `staleAfter` is the number of seconds without a success before the stale-job alerts fire. The default is 2 days, and `none` opts out.
- A job that does not run daily should declare `staleAfter`, set to more than its lease plus two intervals.
- `schedule` is cron in UTC.
- Edit the YAML, then run `npm run regenerate`. The generated outputs are not edited by hand.
