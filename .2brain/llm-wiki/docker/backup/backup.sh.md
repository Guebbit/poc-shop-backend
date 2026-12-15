---
source: docker/backup/backup.sh
generated_at: 2026-12-14T09:47:29.983458+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/backup.sh

## Purpose
The entrypoint for one backup run in the backup container. It dumps the MongoDB database (and, when enabled, Zammad's Postgres) into a restic repository, snapshots the media bucket and Zammad attachments as files, applies retention, then reports success or failure through the heartbeat. It is run by supercronic on `BACKUP_SCHEDULE`. Design and failure behaviour are documented in `docs/operate/backups.md#one-run`.

## Key elements
- `RUN_ID` / `WORK` — a UTC timestamp used as the `run:<id>` tag on every snapshot of the run, and a temp directory that is removed on exit via `trap`.
- `backup_database` (steps 1+2) — writes the Mongo config, runs `mongodump --oplog --archive --numParallelCollections=1` over TLS and streams it into restic with `--stdin-from-command` (tags `db`, `run:`). It keeps the dump's stderr log, extracts per-collection counts with `count_lines` into `counts.tsv`, and stores them as a second snapshot (tag `counts`). It fails if no collections were reported.
- `backup_helpdesk` (step 3) — writes the pgpass file and streams `pg_dump --format=custom` into restic (tag `helpdesk-db`). It then stores `helpdesk_counts` output as a snapshot (tag `helpdesk-counts`) and fails if the counts are empty.
- `backup_files` (step 4) — if `$MEDIA_ENDPOINT` is set, mirrors the media bucket into `MEDIA_MIRROR_DIR` with `rclone sync` (via `s3_rclone`). It adds `$ZAMMAD_STORAGE_DIR` when the helpdesk is wanted and the directory exists, and backs the paths up as one `files` snapshot. If there is nothing to back up, it logs that and returns 0.
- `forget_old` (step 5) — unless `BACKUP_PRUNE=false`, runs `restic forget --group-by host,paths` with the `BACKUP_KEEP_HOURLY/DAILY/WEEKLY/MONTHLY` knobs (defaults 24/7/4/6). It then calls `forget_helpdesk_expired`, which enforces `BACKUP_HELPDESK_MAX_DAYS`.
- `backup_run` — orchestrates the steps. It returns early ("dormant") if `$RESTIC_REPOSITORY` is empty and calls `ensure_repository` first. The database step is skipped when `BACKUP_DATABASE=false`, and the helpdesk step runs only when `helpdesk_wanted`.
- `run_job backup backup_run` — the final line, which runs the whole thing and drives the heartbeat (green, or red with the reason).

## Relationships
The dependency graph lists no neighbors for this file. It sources `common.sh` (path `/usr/local/lib/backup/common.sh`) and depends on the helpers it supplies: `restic_run`, `ensure_repository`, `write_mongo_config`, `write_pgpass`, `count_lines`, `helpdesk_counts`, `helpdesk_wanted`, `s3_rclone`, `forget_helpdesk_expired`, `log`, and `run_job`.

## Notes
- Dumps are deliberately not gzipped, because restic deduplicates raw bytes. The Postgres custom format is already compressed.
- `--stdin-from-command` makes restic refuse the snapshot if the dump command exits non-zero, so a partial dump is never kept. The Mongo dump runs inside a `bash -c` wrapper that only redirects stderr to a log. On failure it prints that log and passes the exit code through.
- The shared `run:` tag lets the restore drill pair a dump with its counts. `forget` groups by `host,paths`, so the run tag does not split retention groups.
- `forget` removes snapshots only. Space is reclaimed by the weekly `prune` in `maintenance.sh`.
- The Mongo flag is `--ssl`, since the Database Tools spell it differently from mongosh (`--tls`).
- In `backup_run`, steps 1-4 do not guard each other: with the shell's error handling set in `common.sh` (not visible here), a failing step would presumably stop the run before `forget_old`. This file does not show that.
