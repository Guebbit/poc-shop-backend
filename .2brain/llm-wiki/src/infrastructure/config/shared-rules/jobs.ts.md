---
source: src/infrastructure/config/shared-rules/jobs.ts
source_sha256: 7b28095f207bbb01080b0a7b550f0a234c5caaa3df3e03913a3a246828683a9b
context_sha256: 60705f71328316cbbbb639a411a56a6d5c7cc8421ca546960bec5b62aad70819
generated_at: 2026-12-14T10:54:58.217810+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/jobs.ts

## Purpose
Defines the zod schemas for a scheduled job's *data*, as written in `shared/rules/jobs.yaml` (the kernel's jobs) and in each module's `module.yaml` `jobs:` block. It covers only what the crontab, the ops table and the stale-job alerts need: name, schedule, summary and `staleAfter`. `run`, the lease and what the job needs booted stay in code (`JobDeclaration` in `@kernel/registry` combines this data with that code).

## Key elements
- `jobDataSchema` (not exported): a strict object with these fields:
  - `name`: must match `reap:*` (deletes or scrubs) or `sweep:*` (retries or drains), in lowercase kebab-case. Unique repo-wide.
  - `schedule`: a five-field cron expression in the container's time zone (UTC). It is checked against `CRON_SHAPE`, which is a shape check, not a cron parser.
  - `summary`: a non-empty one-line description, used as the comment above the job's `docker/crontab` entry.
  - `staleAfter` (optional): a positive integer number of seconds without a success before `ScheduledJobStale` or `FrequentSweepStale` fires, or the literal `'none'` to opt out of both. When absent, the default is two days (`DEFAULT_STALE_AFTER_SECONDS`).
- `JobData`: the type inferred from `jobDataSchema`.
- `jobsBlockSchema`: `z.record(z.string(), jobDataSchema)`. It is a `jobs:` block, with jobs keyed by the handle the generated TypeScript exports them under.
- `jobsSchema`: a strict object `{ jobs: jobsBlockSchema }`, the shape of `shared/rules/jobs.yaml`.

## Relationships
- `registry.ts` in the same directory, `scripts/contracts/generate-shared-rule-schemas.ts` and `tests/unit/infrastructure/config/ops-rules-schemas.test.ts` are linked to this file in the dependency graph. The file itself only shows that it exports schemas and types, so this page does not describe how they use them.
- `scripts/docs/module-descriptor.ts` is also a graph neighbour, and the same caveat applies.
- `src/modules/shop-tasks/jobs.ts` is another neighbour. Per the file header, modules declare jobs in a `jobs:` block, and `jobsBlockSchema` is the shape of that block.

## Notes
- Both objects are strict, so an unknown key is rejected. The source comment says an extra key is either a typo or behaviour that belongs in code.
- The file may use relative imports only, because of a constraint documented in `src/infrastructure/config/shared-rules/load.ts`.
- A job that does not run once a day should declare `staleAfter`. The source comment says it should be more than the job's lease plus two intervals.
