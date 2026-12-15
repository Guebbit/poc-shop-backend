---
source: docker/backup/backup.sh
generated_at: 2026-12-15T05:49:09.870737+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/backup.sh

## Purpose
The script that performs one backup run inside the backup container. It streams a MongoDB dump into restic and records the dump's per-collection counts as a small companion snapshot. When the helpdesk profile runs, it also dumps Zammad's Postgres. It then backs up the media bucket and Zammad attachments as plain files and applies retention. At the end the heartbeat goes green, or red with the reason. Per its header, supercronic runs it on `BACKUP_SCHEDULE`. Design and failure behaviour are documented in `docs/operate/backups.md#one-run`.

## Key elements
- **`RUN_ID` / `WORK`**: `RUN_ID` is a UTC timestamp added to every snapshot of the run as a `run:` tag, so a dump can be paired with its counts. `WORK` is a temp dir removed on exit.
- **`backup_database`** (steps 1–2):
  - Writes the Mongo config, then runs `mongodump --oplog --archive --numParallelCollections=1` over TLS (`--ssl`).
  - Streams the dump into restic via `--stdin-from-command`, so restic refuses the snapshot if the dump exits non-zero. The tag is `db` and the filename is `mongodump.archive`.
  - Keeps the dump's stderr log, and `count_lines` turns it into `counts.tsv`. If that file is empty the run fails.
  - Stores `counts.tsv` as a second snapshot tagged `counts`.
- **`backup_helpdesk`** (step 3):
  - Writes the pgpass file and streams `pg_dump --format=custom` into restic (tag `helpdesk-db`, file `zammad.pgdump`).
  - `helpdesk_counts` produces `helpdesk-counts.tsv`, stored under the tag `helpdesk-counts`. Empty counts fail the run.
- **`backup_files`** (step 4):
  - If `$MEDIA_ENDPOINT` is set, it `rclone sync`s the media bucket into `MEDIA_MIRROR_DIR` through `s3_rclone`.
  - Adds `$ZAMMAD_STORAGE_DIR` when the helpdesk is wanted and the directory exists.
  - Backs the paths up under the tag `files`. If there are none, it logs and returns.
- **`forget_old`** (step 5):
  - Skipped when `BACKUP_PRUNE` is not `true`.
  - Otherwise runs `restic forget --group-by host,paths` with the `BACKUP_KEEP_HOURLY`, `BACKUP_KEEP_DAILY`, `BACKUP_KEEP_WEEKLY` and `BACKUP_KEEP_MONTHLY` knobs. The defaults are 24, 7, 4 and 6.
  - Then calls `forget_helpdesk_expired`, which caps Zammad dumps at `BACKUP_HELPDESK_MAX_DAYS`.
- **`backup_run`**:
  - Does nothing (dormant) if `$RESTIC_REPOSITORY` is empty.
  - Otherwise calls `ensure_repository`, then the database backup (unless `BACKUP_DATABASE` is not `true`), the helpdesk backup (if `helpdesk_wanted`), the files backup and `forget_old`.
- The last line, `run_job backup backup_run`, runs the whole thing under the heartbeat wrapper.

## Relationships
No graph neighbors are listed. The script sources `common.sh` (from `/usr/local/lib/backup/`), which supplies the helpers it calls, such as `restic_run`, `run_job`, `log`, `ensure_repository`, `write_mongo_config`, `write_pgpass`, `count_lines`, `helpdesk_counts`, `helpdesk_wanted`, `s3_rclone` and `forget_helpdesk_expired`. This is the only interaction visible in the file.

## Notes
- The dump is not gzipped, because restic deduplicates raw bytes. The Zammad dump is the exception: `-Fc` is already compressed.
- The mongodump is wrapped in `bash -c` only to redirect its stderr to a log. It replays the log on failure, and restic still sees the exit code.
- `--group-by host,paths` keeps each snapshot kind as its own history, so the per-run tag does not split groups.
- Forgetting only removes snapshots. Per the script's comments, space is reclaimed by a weekly `prune` in a separate script.
