---
source: docker/backup/common.sh
source_sha256: eaeb2946e8dec3dc8b4cdb6dcd6cacb8c37dea8695e6082ec0f7950f7845138b
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:47:41.813008+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/common.sh

## Purpose
Shared library sourced (never run) by the backup scripts. It defines the configuration knobs and their defaults, exports restic's environment, and provides helpers for logging, secrets, restic, the off-host heartbeat, rclone, mongodump config and Zammad handling. Design lives in `docs/operate/backups.md`.

## Key elements
- **Environment setup**: exports `RESTIC_REPOSITORY` (from `BACKUP_REPOSITORY`), `RESTIC_PASSWORD_FILE` and `RESTIC_CACHE_DIR`. If the `restic_repository_env` secret file is non-empty, it is sourced with `set -a` so its `NAME=value` lines (REST login, AWS keys) are exported.
- **Config variables**: `BACKUP_HOST` (defaults to `COMPOSE_PROJECT_NAME`, then `stack`), the `MEDIA_*` settings for the media bucket mirror, `LOCK_WAIT`, the `MONGO_*` login settings and the `HELPDESK_*` / `ZAMMAD_STORAGE_DIR` constants and settings.
- `log` prints a UTC-timestamped `[backup]` line.
- `secret_from_file VAR PATH` reads a secret file into `$SECRET_FROM_FILE`. It drops one trailing newline (`\n` or `\r\n`) and returns an empty result for an empty file. A missing or unreadable file returns 1.
- `HEARTBEAT_TOKEN`: resolved at source time from `BACKUP_HEARTBEAT_TOKEN`, overridden by a non-empty `BACKUP_HEARTBEAT_TOKEN_FILE`. An unreadable token file makes the sourcing script `exit 1`.
- `restic_run` runs `restic --retry-lock $LOCK_WAIT`.
- `ensure_repository` runs `restic init` only when `restic cat config` exits 10 (repository missing). Any other failure is logged and re-run so it surfaces as an error.
- `heartbeat ok|fail [reason]` POSTs to `BACKUP_HEARTBEAT_URL` with curl. On `fail` it swaps `success=true` for `success=false` and adds an `error=` parameter. An empty URL does nothing, and delivery failures are logged but never fatal.
- `run_job NAME cmd...` runs the command as a background job and waits for it, logs duration and sends a green or red heartbeat. It returns the job's exit code.
- `s3_rclone ENDPOINT KEY_ID SECRET_FILE rclone-args...` runs rclone against an S3-compatible endpoint. Options are passed as `RCLONE_S3_*` variables inside a subshell, so no config file is written and the secret stays out of `ps`.
- `write_mongo_config DIR` writes `mongo.yaml` (mode 0600) containing the Mongo password for mongodump/mongorestore.
- `count_lines` filters a mongodump/mongorestore log from stdin into sorted `namespace<TAB>documents` lines.
- `helpdesk_wanted` decides by `BACKUP_HELPDESK`: `true` returns 0, `false` returns 1, and `auto` checks whether `zammad-postgres` resolves with `getent`. Any other value logs an error and exits 1.
- `forget_helpdesk_expired HOST [forget flags]` lists snapshots tagged `helpdesk-db` (optionally for one host), selects those older than `HELPDESK_MAX_DAYS` by absolute age using `jq`, and runs `restic forget` on them.
- A final helper, which writes a 0600 libpq password file and exports `PGPASSFILE`, is only partly visible here.

## Relationships
No graph neighbors are listed. It is meant to be sourced by the backup scripts in the same directory and depends on the external tools `restic`, `rclone`, `curl`, `jq`, `sed` and `getent`.

## Notes
- It sets `set -euo pipefail` in whichever script sources it.
- `run_job` deliberately runs the body in a background subshell. Bash disables `set -e` inside functions called from `if` or `||`, which would let a failed restic step slide through.
- Heartbeat failures are never fatal because the missing ping is itself the alarm. The token file is resolved at source time so a bad file fails the job early.
- Secrets come from files so they do not appear in `docker inspect`, `ps` or `/proc/*/cmdline`.
- The Zammad retention cleanup uses absolute age because `restic forget --keep-within` counts from the newest snapshot. A stopped dump would otherwise be kept forever.
- Setting `BACKUP_REPOSITORY` empty means the backup is dormant.
- The `HELPDESK_*` host, port, user, database and password-file names are fixed constants that match `compose.production.yaml`.
- The media mirror lives in its own volume rather than the cache volume, because restic never backs up its own cache directory.
