---
source: scripts/ops/reapply-erasures.ts
source_sha256: c5dc325df5ead23a6f0bb3e3f5b1a7f3d2327a056265d172823e711e4987634b
context_sha256: 8e7cfa89efffa36c0bbcb18bd5297e2b362c9b6baf6174f50f8856498920188b
generated_at: 2026-12-14T10:27:32.706818+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/reapply-erasures.ts

## Purpose
A manually run ops script (`npm run tool -- ops:reapply-erasures --since <time>`) that re-erases accounts named in the erasure ledger after a restore of an older snapshot. A restore brings back accounts erased after the snapshot. The ledger (`erasureledgers`) outlives the oldest backup, so it still knows them. It must be run on the restored database, with the app, worker, worker-heavy and cron stopped, before the stack starts. The ledger in that database must be the live one or the newest snapshot's, never the restored copy.

## Key elements
- `requiredSince()`: reads `--since` via `flagValue` and returns a `Date`. It throws a usage error if the flag is missing or unparseable, so the run never guesses a replay window.
- `drainAuditSink(report)`: waits 1 second before resolving with the report. The restoration-log audit sink is fire-and-forget, so this gives its Mongo write time to land before the connection closes. The audit log line is written synchronously and is the authoritative record.
- `replay(since)`: registers the enabled modules, calls `startJob()`, boots i18n with the modules' `locales` directories, then calls `reapplyErasures({ since, by, snapshot })`, then `drainAuditSink`. Modules are registered so the real erasure cascade (every module's erase hook) runs, as in the scheduled purge.
- `main()`: validates `--since`, runs `replay`, and logs two entries: a headline with `since` and `countsOf(report)`, then the full report by outcome with every account id. It sets the process exit code to 1 if `report.failed` is non-empty.
- Entry point: `runScript(undefined, main, cleanup)`. The cleanup stops the database and the queue.

## Relationships
- `src/modules/account/services/erasure-ledger.ts`: supplies `reapplyErasures`, `countsOf` and the `ReapplyReport` type. This is where the replay logic lives.
- `scripts/run-script.ts`: `runScript` wraps `main`. No job name is passed, since this is never scheduled. It never rejects, and failure is reported through the exit code.
- `scripts/cli.ts`: `flagValue` reads `--since`, `--snapshot` and `--by`.
- `src/kernel/registry.ts` and `src/modules.ts`: `registerModules(enabledModules)` and `enabledModuleDirectories('locales')`.
- `src/infrastructure/runtime/database.ts`: `startJob` and `stopDatabase`.
- `src/infrastructure/adapters/queue.ts`: `stopQueue` at shutdown.
- `src/infrastructure/adapters/logger.ts`: `logger` for the result logs.
- `src/infrastructure/i18n/index.ts`: `bootI18n`.
- `src/infrastructure/config/dotenv.ts` and `src/infrastructure/runtime/mongoose-boot.ts`: side-effect imports.
- `tests/unit/scripts/ops/reencrypt.test.ts`: listed as a neighbor, but the file shows no direct interaction.

## Notes
- Import order matters. `mongoose-boot` must load before any model, because Mongoose defaults are read at schema build.
- Flags: `--since` (required, ISO time), `--snapshot` (restic snapshot id, for the restoration log), `--by` (who restored, default the OS user).
- Safe to repeat: already-erased accounts are skipped, and failures are retried by rerunning.
- One exception is the final sweep. It deletes held jobs that name an erased account's address, once more after the outbox has settled, because step 4 re-sends restored outbox rows that can hold a new job for an erased address. This sweep needs the addresses of the accounts erased in this run. If it throws, the account is listed under `failed` and the exit code is non-zero. The fix is to restore again and rerun, since the restored accounts bring their addresses back.
- The exit code is non-zero whenever any account could not be erased.
- Runbook: `docs/operate/backups.md#restoring`.
