---
source: docker/backup/restore-drill.sh
<<<<<<< HEAD
generated_at: 2026-12-15T05:49:34.399437+00:00
=======
generated_at: 2026-12-19T05:56:46.905955+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/backup/restore-drill.sh

## Purpose
<<<<<<< HEAD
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
=======

A restore drill script that proves the latest backup can actually be restored and reports how long the restore took (the downtime on a bad day). It restores into throwaway targets only and never touches a live database. It exits 0 only if every step passes. Design notes are referenced at `docs/operate/backups.md#the-restore-drill`.

## Key elements

- **Configuration**: `DRILL_MONGO_HOST` (default `restore-drill-db`), `DRILL_MONGO_PORT` (default `27017`), `DRILL_RESTORE_DIR` (default `/restore`). A temp dir `$WORK` is removed on exit.
- `fail` — logs `DRILL FAILED: <reason>` and exits 1.
- `wait_for_throwaway` — polls the throwaway Mongo over TCP (`/dev/tcp`) for up to 60 tries, one second apart.
- `latest_snapshot <tag>` — returns the newest restic snapshot id for the host and tag, or empty.
- `run_tag <snapshot>` — extracts the snapshot's `run:` tag, which pairs a dump with its counts.
- `compare_tables <what> <actual> <expected>` — awk comparison of `name<TAB>count` files. It tolerates drift of max(5, 1%) per name. It fails on missing names or on a non-zero expected count that restored as 0. It skips `local.*` names.
- `restore_database` (step 1) — streams `mongodump.archive` from `restic dump` into `mongorestore --archive --oplogReplay`.
- `compare_counts` (step 2) — fetches the saved `counts.tsv`, counts the restored copy via `mongodump --archive=/dev/null`, and compares the two.
- `restore_files` (step 3) — restores the latest `files` snapshot with `restic restore --verify`. It skips if there is none.
- `restore_media` (step 3b) — runs only if `DRILL_MEDIA_ENDPOINT` is set and the media mirror exists in the restored files. It syncs the mirror into a throwaway bucket with `rclone sync` (through `s3_rclone`) and verifies it with `rclone check`.
- `drill` — orchestrates the steps, then runs `restic check --read-data-subset` (default `10%`, via `DRILL_CHECK_SUBSET`).
- The last line logs `DRILL PASSED` with the elapsed time, taken from the shell's built-in `SECONDS` counter.

## Relationships

This file has no graph neighbors. It sources a shared helper, `/usr/local/lib/backup/common.sh`, and relies on these names from it: `log`, `restic_run`, `count_lines`, `s3_rclone`, `BACKUP_HOST`, `RESTIC_REPOSITORY`, `MEDIA_MIRROR_DIR` and `MEDIA_BUCKET`. It also needs the external tools `mongorestore`, `mongodump`, `jq` and `awk`. The restic snapshots it reads (tags `db`, `files`, `counts,<run>`) are produced by the backup side. The throwaway Mongo (and the optional throwaway Garage/S3 for media) must be provided by the environment.

## Notes

- Control flags: `BACKUP_DATABASE` (default true) gates the DB steps. `DRILL_RESTORE_FILES` (default true) gates the files and media steps.
- The script fails fast if `RESTIC_REPOSITORY` is empty (the message cites `BACKUP_REPOSITORY`).
- Within one `--tag a,b` restic ANDs the tags. Separate `--tag` flags are ORed. The counts lookup relies on the AND behavior.
- The DB steps look up the db and counts snapshots and run `wait_for_throwaway` before the restore. A missing snapshot fails the drill. A missing files snapshot is only skipped.
- Counts may legitimately drift slightly because the oplog replay includes writes made after the dump started.
- The throwaway media secret key is written to a file under `$WORK` with `umask 077`.
>>>>>>> core
