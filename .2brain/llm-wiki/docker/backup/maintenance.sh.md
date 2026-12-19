---
source: docker/backup/maintenance.sh
<<<<<<< HEAD
generated_at: 2026-12-15T05:49:18.195923+00:00
=======
generated_at: 2026-12-19T05:56:30.898673+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/backup/maintenance.sh

## Purpose
<<<<<<< HEAD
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
=======
Weekly repository upkeep script, run by supercronic on `BACKUP_CHECK_SCHEDULE`. It optionally prunes the restic repository to reclaim space that `forget` released. It then runs an integrity check that reads a rotating percentage of the stored data. Corrupted packs are therefore found well before a restore is needed. Design notes live in `docs/operate/backups.md#integrity-check`.

## Key elements
- `maintain()` is the job body.
  - If `$RESTIC_REPOSITORY` is empty, it logs that `BACKUP_REPOSITORY` is empty ("dormant") and returns 0.
  - If `BACKUP_PRUNE` is `true` (the default), it runs `restic_run prune`.
  - It then runs `restic_run check --read-data-subset=<BACKUP_CHECK_SUBSET>`, with the subset defaulting to `5%`.
- `run_job maintenance maintain` is the entry point. It wraps the job under the name `maintenance`.

## Relationships
- It sources `/usr/local/lib/backup/common.sh`. That file is not a listed graph neighbor, but the script appears to rely on it for `log`, `restic_run`, `run_job` and the `$RESTIC_REPOSITORY` variable. None of these are defined in this file, so their exact behavior isn't visible here.
- The graph lists no other neighbors.

## Notes
- Set `BACKUP_PRUNE=false` for an append-only repository, because it refuses prune.
- Each check reads a different slice of the data, according to the header comment. Over many weekly runs this covers the whole repository.
- On failure, the same heartbeat is pinged red. The next good backup turns it green again.
- An empty repository setting makes the job a successful no-op, not an error.
>>>>>>> core
