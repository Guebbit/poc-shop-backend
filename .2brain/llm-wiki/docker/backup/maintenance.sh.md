---
source: docker/backup/maintenance.sh
generated_at: 2026-12-14T09:48:20.435741+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/maintenance.sh

## Purpose
Weekly repository upkeep script for the backup container, run by supercronic on `BACKUP_CHECK_SCHEDULE`. It optionally prunes the restic repository (reclaiming space released by `forget`) and then verifies a slice of the stored data, so corrupted packs are found well before a restore is needed. Design notes live in `docs/operate/backups.md#integrity-check`.

## Key elements
- `maintain()` — the only function. It does the following:
  - If `$RESTIC_REPOSITORY` is empty, it logs "BACKUP_REPOSITORY is empty: dormant" and returns 0 without doing anything.
  - If `BACKUP_PRUNE` is `true` (the default when unset), it runs `restic_run prune`.
  - It then runs `restic_run check --read-data-subset=<BACKUP_CHECK_SUBSET>`. The subset defaults to `5%`.
- `run_job maintenance maintain` — the entry point. It wraps `maintain` as a job named `maintenance`.

## Relationships
No graph neighbors are listed. The script sources a shared helper library (`common.sh`, under `/usr/local/lib/backup/`), from which `log`, `restic_run` and `run_job` are used. Those helpers are not defined in this file.

## Notes
- Set `BACKUP_PRUNE=false` for an append-only repository, which refuses `prune`.
- Each run reads a different slice of the data, so repeated weekly runs cover the repository over time.
- A failure pings the same heartbeat red. The next successful backup turns it green again.
- Configuration comes from environment variables: `$RESTIC_REPOSITORY`, `BACKUP_PRUNE`, `BACKUP_CHECK_SUBSET` and `BACKUP_CHECK_SCHEDULE`. The last is consumed by the scheduler, not by this script.
