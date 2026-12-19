---
source: src/modules/tasks/module.yaml
source_sha256: c19acd2ce03699e51e34cffa60db60832328b4ee5f86250a6c620a659ded8326
context_sha256: b96ffadcda1d4b368aa01caef3c0378d57ca697fb5e372e4b38f567e163a7aaa
generated_at: 2026-12-19T12:15:13.223497+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/module.yaml

## Purpose
Declarative manifest for the `tasks` module. It describes the module's summary, subdomain, tags, dependencies, scheduled job, and rate limits. The module covers situations someone must take and close, namely contact messages and system-opened tasks, routed to staff who hold the matching permission set.

## Key elements
- **`summary` / `subdomain` / `tags`**: Module description, `generic` subdomain, tagged `tier:shop`.
- **`dependsOn`**:
  - `access`: the roles of a person a task may be assigned to.
  - `users`: the assignee's name, and whether a person exists to be given a task.
- **`jobs.sweepTasksOverdue`**: job `sweep:tasks-overdue`, cron `40 6 * * *`. For each open task, it notifies the staff who work that task's kind once when the task is three days from its due date, and once more when it has passed it. Closed tasks are skipped, and staff already told are not told again.
- **`rateLimits`** (all `audited: true`, `windowMs: shared`, spent on success rather than on failure):
  - `submissions`: per address. Env var `NODE_SUBMISSION_RATE_LIMIT_MAX`, default 5.
  - `submissionIdentity`: per sender email. Env var `NODE_SUBMISSION_RATE_LIMIT_EMAIL_MAX`, default 5.
  - `submissionBlock`: per address block. Env var `NODE_SUBMISSION_RATE_LIMIT_BLOCK_MAX`, default 20.

## Relationships
- `module.ts`, `openapi.yaml` and `asyncapi.domain-events.yaml` sit in the same module directory. This file declares only metadata, jobs and limits. The contact-form submissions the limits bound are presumably the HTTP surface described in `openapi.yaml`, but the manifest does not say so.
- Depends on the `access` and `users` modules, as listed in `dependsOn`.

## Notes
- The rate limits count successful, well-formed submissions only. The `submissions` limit's `bounds` text says a well-formed post is the abuse being bounded, not a failed one.
- Three independent limits apply to the same contact-form submissions, keyed by address, sender email and address block. The block limit is the loosest at 20.
- `windowMs: shared` means the limits take their window from a shared setting. The value is not defined in this file.
