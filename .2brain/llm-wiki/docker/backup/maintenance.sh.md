---
source: docker/backup/maintenance.sh
generated_at: 2026-12-15T05:49:18.195923+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/maintenance.sh

## Purpose
Weekly repository upkeep script, run by supercronic on `BACKUP_CHECK_SCHEDULE`. It optionally prunes data released by `forget`, then runs a partial integrity check of the restic repository. A failure pings the same heartbeat red, and the next good backup turns it green again. Design notes are in `docs/operate/backups.md#integrity-check`.

## Key elements
- `source` of the shared helper library: loads `log`, `restic_run` and `run_job`.
- `maintain()`: the job body.
  - If the `RESTIC_REPOSITORY` variable is empty, it logs that `BACKUP_REPOSITORY` is empty ("dormant") and returns 0.
  - If `BACKUP_PRUNE` is `true` (the default), it runs `restic_run prune`.
  - It then runs `restic_run check --read-data-subset=<BACKUP_CHECK_SUBSET>`. The subset defaults to `5%`.
- `run_job maintenance maintain`: runs `maintain` as the job named `maintenance`.

## Relationships
No graph neighbors. The script relies on a shared helper library sourced at runtime, which provides the helpers above.

## Notes
- Set `BACKUP_PRUNE=false` for an append-only repository, because it refuses prune.
- `--read-data-subset` reads a different slice of the stored data on each run. Repeated runs therefore cover the whole repository over time, so a corrupted pack is found well before a restore needs it.
- An empty repository setting makes the job a successful no-op, not a failure.
