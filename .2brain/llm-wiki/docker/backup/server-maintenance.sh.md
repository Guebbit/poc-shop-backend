---
source: docker/backup/server-maintenance.sh
source_sha256: 9a42ce8f8782ceaf23204ca1afb9265efbf2bb66149955da2c6506ad278c7064
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:48:52.636584+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/server-maintenance.sh

## Purpose
Upkeep job for the backup server (the "second machine"), run by supercronic on `BACKUP_SERVER_SCHEDULE`. For each client repository on the server's own disk it prunes old snapshots and verifies a subset of the data. Clients can only add snapshots (the server is append-only), so this script is the one place old snapshots get deleted.

## Key elements
- **`DATA_DIR` / `CLIENTS_DIR`**: from `BACKUP_SERVER_DATA_DIR` (default `/data`) and `BACKUP_SERVER_CLIENTS_DIR` (default `/clients`). Expected layout is `/data/<client>/` for the repository and `/clients/<client>/password` for its restic password.
- **`maintain_client <client>`**: sets `RESTIC_REPOSITORY` and `RESTIC_PASSWORD_FILE`, then chains three steps with `&&`:
  1. `restic_run forget --group-by host,paths --prune` with the keep knobs `BACKUP_KEEP_HOURLY` (24), `BACKUP_KEEP_DAILY` (7), `BACKUP_KEEP_WEEKLY` (4) and `BACKUP_KEEP_MONTHLY` (6).
  2. `forget_helpdesk_expired '' --prune`, a second pass for Zammad dumps tagged `helpdesk-db`. It enforces `BACKUP_HELPDESK_MAX_DAYS` here as well, because the client skips its own pruning when its side is append-only (`BACKUP_PRUNE=false`).
  3. `restic_run check --read-data-subset` with `BACKUP_CHECK_SUBSET` (default `5%`).
- **`maintain_all`**: loops over `$CLIENTS_DIR/*/`. It skips clients that have no directory under `$DATA_DIR`. Each client runs in a subshell, and failures are collected and logged as `failed: ...`. It returns 1 if any client failed.
- **`run_job server-maintenance maintain_all`**: the entry point. It wraps the run in the shared job and heartbeat handling.

## Relationships
None of the listed graph neighbors apply, since the file has no graph neighbors. It uses helpers (`restic_run`, `forget_helpdesk_expired`, `log`, `run_job`) that it expects to be defined by a script it sources at startup. The repositories it maintains are the same ones that clients reach through rclone's `--private-repos` path.

## Notes
- The whole run sends one heartbeat (`BACKUP_HEARTBEAT_URL`). A red result names the failing client.
- One failing client never stops the others. The `||` around the subshell in `maintain_all` is deliberate.
- The `&&` chain in `maintain_client` is also deliberate. The function runs on the left of `||`, where bash ignores `set -e`, so separate lines would not stop after a failed step.
- No `--host` filter is used. Every host label in a repository is the client's own, and `--group-by host,paths` keeps each stack's dump, counts and files as separate histories.
- The password file for a client is read from `$CLIENTS_DIR/<client>/password`, and the loop starts from `$CLIENTS_DIR`. A client directory with no password file would fail inside `maintain_client` rather than be skipped.
