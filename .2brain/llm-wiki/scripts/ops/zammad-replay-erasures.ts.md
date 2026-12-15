---
source: scripts/ops/zammad-replay-erasures.ts
source_sha256: a4207c2aebb8b8e677c9b5548bca1dff94268cb90e53146ecbc7b72ef7c50794
context_sha256: a508a7628ec967e034cbb5a18b05f18adda915d8df06ffa1dc6c8ddd1db6098c
generated_at: 2026-12-14T10:28:17.728168+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/zammad-replay-erasures.ts

## Purpose
A manual, operator-run script (`npm run tool -- zammad:replay-erasures --since <time>`) that re-deletes in Zammad the customers who were erased after a Zammad dump was taken. Restoring Zammad alone from a dump resurrects customers erased since; our own erase-job rows (`zammaderasejobs`) outlive the dump and still hold the Zammad ids, so they can be replayed. It runs against our live database, after the Zammad restore and before the channels are restarted (see `docs/operate/zammad.md#restore`).

## Key elements
- `requiredSince()` — reads `--since` via `flagValue` and returns a `Date`. Throws a usage error if it is missing or unparseable, so the wrong window is never replayed.
- `drainAuditSink()` — waits 1 second so the fire-and-forget restoration-log audit row can reach Mongo before the connection closes. The audit LOG line is written synchronously and is the authoritative record.
- `main()` — the script body:
  1. Parses `--since`.
  2. Calls `startJob()`.
  3. Calls `zammadService.replayErasures({ since, by, snapshot })`, which returns the reopened jobs. `by` defaults to the OS username.
  4. Calls `zammadService.sweepErasures()` for one erase pass, which returns the handled jobs.
  5. Logs `Zammad erasures replayed.` with `since`, `reopened` and `handled`.
  6. Waits for `drainAuditSink`.
- Entry point — `runScript(undefined, main, () => stopDatabase())`, invoked with `void`.

Flags:
- `--since` (required) — the dump's time. Jobs completed from then on are replayed.
- `--snapshot` — the dump or snapshot restored, recorded in the restoration log.
- `--by` — who restored, recorded in the restoration log.

## Relationships
- `scripts/cli.ts` — provides `flagValue` for reading the flags.
- `scripts/run-script.ts` — `runScript` wraps `main`. It is passed no job name and a cleanup callback that stops the database.
- `src/infrastructure/config/dotenv.ts` — imported for its side effect of loading environment config.
- `src/infrastructure/runtime/mongoose-boot.ts` — imported for its side effect, before any model loads, because Mongoose defaults are read when schemas are built.
- `src/infrastructure/runtime/database.ts` — `startJob` opens the database connection and `stopDatabase` closes it on exit.
- `src/infrastructure/adapters/logger.ts` — supplies the `logger` used to report the final summary.
- `src/modules/zammad/index.ts` — exports `zammadService`, whose `replayErasures` and `sweepErasures` do the actual work. `src/modules/zammad/services/index.ts` sits behind it.

## Notes
- Replay sets the matching jobs back to pending and files the deletion tasks. A customer the restored Zammad does not hold counts as done, and a restoration-log audit row is written.
- The scheduled `sweep:zammad-erasures` job later follows the tasks to `completed`.
- It is safe to repeat. A job already pending is left alone, and one already completed again is reopened.
- Never run it on a schedule. The import order matters: `dotenv`, then `mongoose-boot`, then anything that loads models.
- The `eslint-disable` on the floating promise is justified in the file: `runScript` never rejects and reports failure through `process.exitCode`.
