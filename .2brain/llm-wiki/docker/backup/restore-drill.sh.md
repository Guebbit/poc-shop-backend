---
source: docker/backup/restore-drill.sh
generated_at: 2026-12-15T05:49:34.399437+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/restore-drill.sh

## Purpose
A bash script that proves the latest backup can actually be restored, and reports how long that took (the downtime "on a bad day"). It restores into throwaway services only, never a live database, and exits 0 only if every step passes. Design notes live in `docs/operate/backups.md#the-restore-drill`.

## Key elements
- **Config variables**: `DRILL_MONGO_HOST` and `DRILL_MONGO_PORT` (default `restore-drill-db:27017`), `DRILL_HELPDESK_HOST` and `DRILL_HELPDESK_PORT` (default `restore-drill-helpdesk-db:5432`), `DRILL_RESTORE_DIR` (default `/restore`). `WORK` is a temp dir removed on exit.
- `fail()`: logs `DRILL FAILED: …` and exits 1.
- `wait_for_throwaway()` / `wait_for_helpdesk_throwaway()`: poll up to 60 s for the throwaway Mongo (TCP connect) or Postgres (`pg_isready`).
- `latest_snapshot()`: newest restic snapshot id for a tag (this host), or empty.
- `run_tag()`: returns a snapshot's `run:` tag, which pairs a dump with its counts snapshot.
- `compare_tables()`: awk comparison of `name<TAB>count` files. It allows drift of max(5, 1%) per name. A missing name, or a name that was non-empty and is now empty, fails. It skips `local.*` names.
- `restore_database()`: streams `mongodump.archive` from restic into `mongorestore --archive --oplogReplay`.
- `compare_counts()`: counts the restored Mongo by running `mongodump --archive=/dev/null` and parsing its output with `count_lines`. It then compares with the saved `counts.tsv`.
- `restore_helpdesk()`: creates the role and database in the throwaway Postgres, then runs `pg_restore --no-owner --no-privileges --exit-on-error` on `zammad.pgdump`. It then counts with `helpdesk_counts` and compares with `helpdesk-counts.tsv`.
- `restore_files()`: runs `restic restore --verify` of the latest `files` snapshot. It skips if there is none.
- `restore_media()`: if `DRILL_MEDIA_ENDPOINT` is set and the restored files contain the media mirror, it runs `rclone sync` into a throwaway bucket and then `rclone check`, via `s3_rclone`.
- `drill()`: orchestrates the steps. It ends with `restic check --read-data-subset` (default 10%, set by `DRILL_CHECK_SUBSET`).

## Relationships
No graph neighbors. The script sources `/usr/local/lib/backup/common.sh` and relies on it for `log`, `restic_run`, `count_lines`, `helpdesk_counts`, `s3_rclone`, `RESTIC_REPOSITORY`, `BACKUP_HOST`, `HELPDESK_USER`/`HELPDESK_DB`, `MEDIA_MIRROR_DIR` and `MEDIA_BUCKET`. It also needs `restic`, `jq`, `mongorestore`, `mongodump`, `psql`, `pg_restore` and `pg_isready` on the PATH.

## Notes
- Step toggles: `BACKUP_DATABASE` (default true) gates the Mongo steps; `DRILL_RESTORE_FILES` (default true) gates the files and media steps.
- The Zammad step runs only if a `helpdesk-db` snapshot exists. Otherwise it logs a skip. If a dump exists but its counts snapshot is missing, the drill fails.
- Counts snapshots are found with `--tag "counts,<run>"`. In restic, a comma inside one `--tag` means AND, while separate `--tag` flags mean OR.
- The media bucket credentials come from `DRILL_MEDIA_ACCESS_KEY_ID` and `DRILL_MEDIA_SECRET_KEY`. The key is written to a `umask 077` temp file.
- The final message reports `$SECONDS`, the total elapsed time of the script.
