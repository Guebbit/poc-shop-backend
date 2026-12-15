---
source: docker/backup/entrypoint.sh
source_sha256: 7ad3e0ae3d531fea228a3d9ebee2008e64e138abdf16988a048620a7ee4ba3aa
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:48:11.866532+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/entrypoint.sh

## Purpose
Start script for the `backup` service container. It turns environment variables into a crontab, validates it, and then replaces itself with `supercronic` to run the scheduled jobs. A header comment points to `docs/operate/backups.md#the-knobs` for the design.

## Key elements
- **`CRONTAB`**: path of the generated crontab. It comes from `BACKUP_CRONTAB` and defaults to `/tmp/crontab`.
- **Server mode** (`BACKUP_SERVER_MODE=true`): writes a single `backup-server-maintenance` entry on `BACKUP_SERVER_SCHEDULE` (default `0 4 * * 0`). A comment describes this as the second machine's kit (`compose.backup-server.yaml`) and says it does prune and check only.
- **Dormant mode** (`BACKUP_REPOSITORY` empty): writes a comment-only crontab. The container idles and stays healthy, and no boot warning is printed.
- **Normal mode**: writes two entries:
  - `backup-job` on `BACKUP_SCHEDULE` (default `0 * * * *`).
  - `backup-maintenance` on `BACKUP_CHECK_SCHEDULE` (default `30 3 * * 0`).
- **`supercronic -test`**: parses the crontab and exits. A bad cron expression stops the container at boot.
- **`exec supercronic`**: runs with `-passthrough-logs` and `-prometheus-listen-address 127.0.0.1:9746`.

## Relationships
No graph neighbors. The script is self-contained in the dependency graph. It writes `backup-job`, `backup-maintenance` and `backup-server-maintenance` into the crontab as commands, and their definitions are not in this file.

## Notes
- The script uses `set -euo pipefail`, so any failure at startup, including the `-test` check, aborts the container.
- `exec` makes supercronic the container's main process (it replaces the shell).
- Supercronic serves `/health` (used as the container healthcheck) on loopback only (`127.0.0.1:9746`).
- Server mode takes precedence over the empty-`BACKUP_REPOSITORY` check, so server mode runs even when `BACKUP_REPOSITORY` is unset.
- Job output goes straight to the container log.
