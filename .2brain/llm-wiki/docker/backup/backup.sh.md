---
source: docker/backup/backup.sh
generated_at: 2026-12-19T10:23:05.295155+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/backup.sh

## Purpose
The entrypoint for one backup run. It dumps the MongoDB database, and Zammad's Postgres when the helpdesk profile is on. It also mirrors media and attachment files, saves everything into a restic repository, and applies retention. A supercronic job runs it on `BACKUP_SCHEDULE`. The heartbeat goes green when the run succeeds and red, with the reason, when it fails. Design and failure behaviour are documented in `docs/operate/backups.md#one-run`.

## Key elements
- **Setup**: sources `common.sh` (installed at `/usr/local/lib/backup/common.sh`). It sets `RUN_ID` (a UTC timestamp) and a temp `WORK` dir that is removed on exit. Every snapshot in a run carries the tag `run:$RUN_ID`, so a dump can be paired with its counts.
- **`backup_database`** (steps 1 and 2):
  - Writes the Mongo config.
  - Streams `mongodump --oplog --archive --numParallelCollections=1` over TLS into restic with `--stdin-from-command`, tagged `db`. restic refuses the snapshot if the dump exits non-zero. The dump is not gzipped, because restic deduplicates raw bytes.
  - The wrapper `bash -c` only redirects the dump's stderr to `dump.log`.
  - `count_lines` turns the log's "done dumping" lines into `counts.tsv`. This is saved as a second snapshot tagged `counts`. The function fails if no collections were reported.
- **`backup_helpdesk`** (step 3):
  - Writes a pgpass file.
  - Streams `pg_dump --format=custom` into restic (tag `helpdesk-db`, file `zammad.pgdump`).
  - Runs `helpdesk_counts` for ticket and user counts, saved as tag `helpdesk-counts`. It fails if the counts are empty.
- **`backup_files`** (step 4):
  - If `$MEDIA_ENDPOINT` is set, it runs `rclone sync` of the media bucket into `MEDIA_MIRROR_DIR` through `s3_rclone`.
  - It adds `$ZAMMAD_STORAGE_DIR` when the helpdesk is wanted and the directory exists.
  - It backs up the paths as plain files with tag `files`. If there are no paths, it logs and returns.
- **`forget_old`** (step 5):
  - Skipped when `BACKUP_PRUNE` is not `true`.
  - Runs `restic forget --group-by host,paths` with the `BACKUP_KEEP_HOURLY`, `BACKUP_KEEP_DAILY`, `BACKUP_KEEP_WEEKLY` and `BACKUP_KEEP_MONTHLY` knobs (defaults 24, 7, 4 and 6).
  - Then calls `forget_helpdesk_expired`, which enforces `BACKUP_HELPDESK_MAX_DAYS`.
- **`backup_run`**: the orchestrator.
  - If `$RESTIC_REPOSITORY` is empty, it logs "dormant" and returns 0.
  - Otherwise it calls `ensure_repository`.
  - It runs the database step unless `BACKUP_DATABASE` is not `true`.
  - It runs the helpdesk step if `helpdesk_wanted`.
  - Then it runs `backup_files` and `forget_old`.
- The last line is `run_job backup backup_run`, which runs the whole thing and reports the heartbeat.

## Relationships
The graph lists no neighbors. The script relies on helpers from `common.sh`, which it sources: `restic_run`, `ensure_repository`, `run_job`, `log`, `write_mongo_config`, `write_pgpass`, `count_lines`, `helpdesk_counts`, `helpdesk_wanted`, `s3_rclone` and `forget_helpdesk_expired`. The script's comments say a weekly `prune` in a separate maintenance script reclaims space after `forget`. They also say supercronic is what invokes this script.

## Notes
- Running `forget` does not free space. Only the weekly `prune` does.
- The `run:` tag is deliberately left out of the grouping (`--group-by host,paths`). Each dump, its counts and the files keep separate histories.
- The dump log is copied to stderr, both on dump failure and after success.
- Connection and config values come from environment variables such as `MONGO_HOST`, `MONGO_PORT`, `MONGO_USER`, `MONGO_CA_FILE`, `HELPDESK_*`, `MEDIA_*` and `BACKUP_HOST`. They are not defined in this file.
