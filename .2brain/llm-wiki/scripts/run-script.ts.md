---
source: scripts/run-script.ts
source_sha256: 74e75d37fb8d497f831e9fe23fc92b334aaea1f23b64466d88383a93b6e75d7a
context_sha256: f1e47dcd0fa1000052eb68fa8a0cd26751ec67f6ab1e9634ba929c8e85e6ee1f
generated_at: 2026-12-19T10:44:29.710129+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/run-script.ts

## Purpose
Entry-point wrapper for the one-shot scripts in `scripts/db/` and `scripts/ops/`. It gives them a non-zero exit code on failure, cleanup on the failure path, a readable logged error, and a recorded job outcome that `GET /observability/health` and `job_last_success_timestamp_seconds` can see. Every crontab line (`docker/crontab`) goes through it.

## Key elements
- `runScript(name, main, cleanup)` is the only export. It returns a promise that never rejects, because failure is reported through `process.exitCode`.
  - `name` is the job identity, normally the npm script name (e.g. `reap:orders`). It is `undefined` for one-off setup scripts and for `reap:inactive-accounts`.
  - `main` is the script's work. Throwing marks the run as failed.
  - `cleanup` is required and closes whatever `main` opened. It runs on both the success and failure paths.
- `runChecked(name, main, cleanup)` (internal) runs `main`, then calls `recordJobOutcome(name, { failed: false })` on success. On failure it logs the error and stack, sets `process.exitCode = 1`, and records `{ failed: true, error }`. `cleanup` always runs in `finally`. A cleanup failure is logged as a warning and does not change the exit code.
- `refuseToRun(error, cleanup)` (internal) handles a configuration that fails validation. It logs the error, sets exit code 1, and still runs `cleanup`. It records no job outcome.

## Relationships
- `runScript` first calls `loadDevelopmentDoubles()` from `src/app/development-doubles`. This is a no-op outside `NODE_ENV=development`, and it runs first so the config check sees the environment the process will actually use.
- It then lazily imports `src/app/config` and calls `assertProcessConfig()`. A failure there goes to `refuseToRun`.
- It logs through `@infrastructure/adapters/logger`.
- It records outcomes with `recordJobOutcome` from `@infrastructure/persistence/lease`.
- The `scripts/db/*` scripts (`cache-clear`, `sync-indexes`, `sync-media`), the `scripts/ops/*` scripts (`check-config`, `reapply-erasures`, `reencrypt`, `run-job`, `zammad-replay-erasures`, `zammad-setup`), `scenarios/apply.ts` and `src/modules/access/scripts/bootstrap-access.ts` are its neighbors in the dependency graph. They are the scripts that run under this wrapper. Only the file's comments confirm this for `db/`, `ops/` and `access:*` setup scripts, so check each script's own code to see how it calls `runScript`.

## Notes
- The code uses `process.exitCode` instead of `process.exit()` so Node can drain stdout and pending handles. `exit()` would truncate in-flight log writes.
- Pass `name` as `undefined` for jobs with no scheduled interval to alert on. `db:cache:clear` never opens Mongo, so writing a lease row for it would fail.
- `reap:inactive-accounts` passes `undefined` and records its outcome through its own `withLease` document, because its "exactly one runner" guarantee already lives there.
- The config module is imported lazily, so a script that fails validation never loads what it would have run.
