---
source: scripts/ops/run-job.ts
source_sha256: 5cdf1f119f8ce4ca7b0ef599efb173936ed920112cd2ebea9b50d02aa599c7fc
context_sha256: d354a58492d1c1bcf3edcd8b5fdf1522239fede89e7e4b47d1e8e32c7b452341
generated_at: 2026-12-14T10:28:02.614379+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/run-job.ts

## Purpose
The single runner for every scheduled job, invoked as `npm run job <name>` (e.g. `npm run job reap:orders`). It looks up the named job declaration, connects, boots like the app, runs the job (under its lease, if it has one), and records the outcome for `/observability/health`. It is meant to be run from cron (`docker/crontab`, generated from the same declarations), never on boot. With no name or an unknown name it prints the known jobs and exits non-zero.

## Key elements
- `allJobs()`: returns every job in this build: `appJobs` (jobs no module owns) followed by `resolveJobs(enabledModules)`.
- `execute(job)`: connects and works in one of two orders. If `job.connectFirst === false`, it runs `runJobWork(job)` and then `startJob()`. Otherwise it runs `startJob()`, then `prepareJob()`, then `runJobWork(job)`.
- `requestedJob()`: reads the job name from the command line with `parseArgs` (positionals only). It returns the matching `JobDeclaration`, or logs `Unknown job ...` with the list of known names and calls `process.exit(1)`.
- Module-level `job`: the resolved job, computed at import time.
- Entry point: `runScript(...)` runs `execute(job)`. It records the outcome under `job.name`, or passes `undefined` when the job has a lease. On both paths it then closes `stopDatabase()` and `stopQueue()` in parallel, followed by `stopPubSub()`.

## Relationships
- `scripts/ops/prepare-job.ts`: provides `prepareJob` (boot like the app) and `runJobWork` (the work itself).
- `scripts/run-script.ts`: provides `runScript`, which wraps execution, records the outcome and handles cleanup.
- `src/app/jobs.ts`: provides `appJobs`, the declarations that belong to no module.
- `src/modules.ts`: provides `enabledModules`, whose manifests' `jobs` are collected through `resolveJobs`.
- `src/kernel/registry.ts`: provides `resolveJobs` and the `JobDeclaration` type.
- `src/infrastructure/runtime/database.ts`: provides `startJob` (connect) and `stopDatabase`.
- `src/infrastructure/adapters/queue.ts`: provides `boundQueueRetries` and `stopQueue`.
- `src/infrastructure/adapters/pubsub.ts`: provides `stopPubSub`.
- `src/infrastructure/config/dotenv.ts` and `src/infrastructure/runtime/mongoose-boot.ts`: side-effect imports that load env and set Mongoose defaults.
- `tests/unit/scripts/ops/reencrypt.test.ts`: listed as a graph neighbor. The file content shows no direct interaction.

## Notes
- Import order matters. `mongoose-boot` must load before any model, because Mongoose defaults are read when schemas are built.
- `boundQueueRetries()` is called because a job process has no forced-exit deadline. It must give up on a dead broker instead of retrying forever.
- `runScript` never rejects. Failure is reported via `process.exitCode`.
- A leased job records its outcome through its own lease document, so a skipped run is not recorded as a success.
- Pub/sub is stopped last because a still-draining queued consumer may publish, and the connection reopens on demand.
- Jobs are idempotent, so a missed or overlapping cron run costs nothing.
- `connectFirst === false` is for sweeps that never need Mongo. Such a job skips `prepareJob()`, since it has nothing to boot and renders no mail.
- The job lookup runs at module load, so an unknown name exits before any connection is made.
