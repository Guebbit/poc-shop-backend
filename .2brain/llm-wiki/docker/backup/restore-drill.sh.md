---
source: docker/backup/restore-drill.sh
generated_at: 2026-12-14T09:48:38.368241+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/restore-drill.sh

## Purpose

A restore drill script that proves the latest backup actually restores and measures how long that takes. It restores the newest snapshots into throwaway services (Mongo, optionally Postgres for Zammad, optionally a Garage media bucket), compares restored counts and files against what was recorded at backup time, runs a partial `restic check`, and prints the elapsed time as the expected downtime on a bad day. It exits 0 only if every step passes and never touches a live database.

## Key elements

- **Config variables**: `DRILL_MONGO_HOST` and `DRILL_MONGO_PORT` (default `restore-drill-db:27017`), `DRILL_HELPDESK_HOST` and `DRILL_HELPDESK_PORT` (default `restore-drill-helpdesk-db:5432`), `DRILL_RESTORE_DIR` (default `/restore`). `WORK` is a temp dir removed on exit.
- `fail()`: logs `DRILL FAILED: <reason>` and exits 1.
- `wait_for_throwaway()` / `wait_for_helpdesk_throwaway()`: poll up to 60 s for the throwaway Mongo (TCP connect) or Postgres (`pg_isready`).
- `latest_snapshot <tag>`: newest restic snapshot id for the tag on `$BACKUP_HOST`, or empty.
- `run_tag <snapshot>`: returns the snapshot's `run:` tag, which pairs a dump with its counts snapshot.
- `compare_tables <what> <actual> <expected>`: awk comparison of `name<TAB>count` files. It allows drift of max(5, 1%) per name and skips `local.*` names. A missing name, or a nonzero expected count restored as 0, always fails.
- `restore_database()`: step 1. It streams `mongodump.archive` through `restic dump` into `mongorestore --archive --oplogReplay`.
- `compare_counts()`: step 2. It counts the restored Mongo by running `mongodump --archive=/dev/null`, parses the output with `count_lines`, and compares to the saved `counts.tsv`.
- `restore_helpdesk()`: step 3. It creates the role and database in the throwaway Postgres, restores `zammad.pgdump` with `pg_restore --no-owner --no-privileges --exit-on-error`, then compares `helpdesk_counts` output to the saved `helpdesk-counts.tsv`.
- `restore_files()`: step 4. It restores the latest `files` snapshot with `restic restore --verify`. It skips if there is no snapshot.
- `restore_media()`: step 4b. It runs only if `DRILL_MEDIA_ENDPOINT` is set and the mirror directory exists in the restored files. It does `rclone sync` into the throwaway bucket, then `rclone check` against it.
- `drill()`: orchestrates everything, then runs `restic check --read-data-subset` (default `10%`, via `DRILL_CHECK_SUBSET`).

## Relationships

No graph neighbors. The script sources a shared `common.sh` (via `/usr/local/lib/backup/common.sh`) and relies on helpers and variables from it that are not defined in this file: `log`, `restic_run`, `count_lines`, `helpdesk_counts`, `s3_rclone`, `RESTIC_REPOSITORY`, `BACKUP_HOST`, `HELPDESK_USER`, `HELPDESK_DB`, `MEDIA_MIRROR_DIR`, `MEDIA_BUCKET`. A header comment points to a design document for background.

## Notes

- Toggles: `BACKUP_DATABASE` (default `true`) gates the Mongo steps. `DRILL_RESTORE_FILES` (default `true`) gates the files and media steps.
- The Zammad step runs only if a `helpdesk-db` snapshot exists. Otherwise it logs a skip.
- The matching counts snapshot is found with `--tag "counts,$run"`. In restic, a comma inside one `--tag` means AND, while separate `--tag` flags mean OR.
- The drill fails up front if `RESTIC_REPOSITORY` is empty.
- The final "DRILL PASSED" line reports `$SECONDS`, the total elapsed time of the script.
- The throwaway Mongo has no auth. The throwaway Postgres uses trust auth. Neither should be a live instance.
- The media secret key is written to a temp file under `umask 077`, so it is not passed on the command line.
