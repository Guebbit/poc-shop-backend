---
source: scripts/run-script.ts
source_sha256: 74e75d37fb8d497f831e9fe23fc92b334aaea1f23b64466d88383a93b6e75d7a
context_sha256: 8d391a569d395fbcabb96d3f87067c2e250ed31e1ce3e37019a88dd6d8045ba6
generated_at: 2026-12-14T10:29:37.924859+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/run-script.ts

## Purpose
Entry-point wrapper for the one-shot scripts under `scripts/db/` and `scripts/ops/`. It gives them a non-zero exit code on failure, cleanup on the failure path, a readable logged error, and a recorded job outcome that `GET /observability/health` and `job_last_success_timestamp_seconds` can see. Every crontab line in `docker/crontab` goes through it.

## Key elements
- `runScript(name, main, cleanup)` is the only export.
  - `name` is the job identity, which is the npm script name (e.g. `reap:orders`). It may be `undefined`.
  - `main` is the script's work. Throwing marks the run as failed.
  - `cleanup` closes whatever `main` opened. It is required and runs on both success and failure.
  - The returned promise never rejects. Failure is reported through `process.exitCode`.
- Startup order inside `runScript`:
  1. `loadDevelopmentDoubles()` runs first. It is a no-op outside `NODE_ENV=development`.
  2. `../src/app/config` is imported lazily, and `assertProcessConfig()` validates the environment.
  3. If validation passes, `runChecked` runs. If it throws, `refuseToRun` runs.
- `runChecked` (internal) runs `main`.
  - On success it calls `recordJobOutcome(name, { failed: false })` when `name` is set.
  - On error it logs "Script failed." with the message and stack, sets `process.exitCode = 1`, and records a failed outcome.
  - In `finally` it runs `cleanup`. A cleanup error is logged as a warning and does not change the exit code.
- `refuseToRun` (internal) logs "Script refused to run: invalid configuration.", sets exit code 1, and still runs `cleanup`. A cleanup failure there is only logged as a warning. No job outcome is recorded.

## Relationships
- `src/app/config.ts`: dynamically imported. Its `assertProcessConfig` gates every run.
- `src/app/development-doubles.ts`: `loadDevelopmentDoubles` runs before config validation, so validation sees the environment the process will actually use. For example, the `log` mail transport is valid only there.
- `src/infrastructure/adapters/logger.ts`: all error and warning output goes through this logger.
- `@infrastructure/persistence/lease`: `recordJobOutcome` writes the outcome that health and metrics read.
- `@guebbit/js-toolkit`: `extractErrorMessage` formats the errors.
- `scripts/db/*` (`cache-clear`, `sync-indexes`, `sync-media`) and `scripts/ops/*` (`check-config`, `reapply-erasures`, `reencrypt`, `run-job`, `zammad-replay-erasures`, `zammad-setup`): the graph lists these as neighbors, and this header describes the wrapper as serving the one-shot scripts in `db/` and `ops/`. The listed files are not shown in the content here.
- `scenarios/apply.ts`, `docs/reference/scripts.md` and `docs/reference/data.md`: listed as neighbors, but the file shows no interaction with them.

## Notes
- `name` must be `undefined` for one-off `db:*`/`access:*` setup scripts. They have no schedule to alert on, and `db:cache:clear` never opens Mongo, so writing a lease row would fail.
- `reap:inactive-accounts` also passes `undefined`. It records its outcome through its own `withLease` document, where its "exactly one runner" guarantee lives.
- It sets `process.exitCode` instead of calling `process.exit()`, so Node can drain stdout and pending handles without truncating log writes.
- When validation fails, no outcome is recorded. The job never ran, and recording one needs the database the bad configuration may describe.
- `cleanup` has no default on purpose. A silent no-op default could let a script quietly stop closing its connections.
