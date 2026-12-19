---
source: docker/backup/restore-drill.sh
generated_at: 2026-12-19T10:23:50.332160+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/restore-drill.sh

## Purpose
A restore drill that proves the latest backup can actually be restored, and reports how long that took (the "downtime on a bad day"). It restores snapshots from the restic repository into throwaway services, compares the results with counts saved at backup time, and runs a partial `restic check`. It exits 0 only if every step passes and never touches a live database. Design notes are in `docs/operate/backups.md#the-restore-drill`.

## Key elements
- **Config variables**: `DRILL_MONGO_HOST/PORT` (default `restore-drill-db:27017`), `DRILL_HELPDESK_HOST/PORT` (default `restore-drill-helpdesk-db:5432`), `DRILL_RESTORE_DIR` (default `/restore`). A temp dir `$WORK` is removed on exit.
- `fail`: logs `DRILL FAILED: <reason>` and exits 1.
- `wait_for_throwaway` / `wait_for_helpdesk_throwaway`: retry for up to 60 seconds until the throwaway Mongo (TCP connect) or Postgres (`pg_isready`) accepts connections.
- `latest_snapshot <tag>`: returns the newest restic snapshot id for a tag on `$BACKUP_HOST`, or an empty string.
- `run_tag <snapshot>`: returns the snapshot's `run:` tag, which pairs a dump with its counts snapshot.
- `compare_tables <what> <actual> <expected>`: an awk comparison of `name<TAB>count` files. It allows drift of max(5, 1%) per name. A missing name, or a non-empty expectation that came back as 0, fails. Names starting with `local.` are skipped.
- `restore_database`: streams `mongodump.archive` from restic into `mongorestore --archive --oplogReplay`.
- `compare_counts`: restores the expected `counts.tsv`, counts the restored Mongo by running `mongodump --archive=/dev/null` and parsing its output with `count_lines`, then compares.
- `restore_helpdesk`: creates a role and database in the throwaway Postgres, restores `zammad.pgdump` with `pg_restore --no-owner --no-privileges --exit-on-error`, counts with `helpdesk_counts`, and compares against `helpdesk-counts.tsv`.
- `restore_files`: restores the latest `files` snapshot into `$RESTORE_DIR` with `--verify`. It skips if there is no snapshot.
- `restore_media`: if `DRILL_MEDIA_ENDPOINT` is set and the restored files contain the `MEDIA_MIRROR_DIR` directory, it uses `s3_rclone sync` to load the mirror into a throwaway bucket, then `s3_rclone check` to compare.
- `drill`: orchestrates the steps. The script runs `drill`, then logs a "DRILL PASSED" line with the elapsed `${SECONDS}`.

## Relationships
No graph neighbors. It sources `common.sh` from `/usr/local/lib/backup/` and relies on helpers and variables defined there: `log`, `restic_run`, `count_lines`, `helpdesk_counts`, `s3_rclone`, `RESTIC_REPOSITORY`, `BACKUP_HOST`, `HELPDESK_USER`, `HELPDESK_DB`, `MEDIA_MIRROR_DIR` and `MEDIA_BUCKET`. It also needs the external tools `restic`, `jq`, `mongorestore`, `mongodump`, `psql`, `pg_restore`, `pg_isready` and `rclone`, plus the throwaway Mongo, Postgres and (optionally) S3-compatible media services.

## Notes
- Flow of `drill`:
  - Fails if `RESTIC_REPOSITORY` is empty.
  - The database step runs only when `BACKUP_DATABASE` is not `false`. A missing db or counts snapshot is a failure.
  - The Zammad step runs only if a `helpdesk-db` snapshot exists. Otherwise it logs a skip.
  - The files and media steps run unless `DRILL_RESTORE_FILES=false`.
  - It ends with `restic check --read-data-subset` using `DRILL_CHECK_SUBSET` (default `10%`).
- The counts snapshot is found with `--tag "counts,$run"`. In restic, a comma inside one `--tag` means AND, and separate `--tag` flags mean OR.
- Counts can drift slightly because the live dump window and the oplog replay land later writes, which is why `compare_tables` has a tolerance.
- The media step uses fixed credentials for the throwaway server, taken from `DRILL_MEDIA_*` variables. These are not the live ones.
