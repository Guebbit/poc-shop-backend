---
source: docker/backup/maintenance.sh
generated_at: 2026-12-19T10:23:32.033960+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/maintenance.sh

## Purpose
Weekly repository upkeep script, run by supercronic on `BACKUP_CHECK_SCHEDULE`. It optionally prunes the restic repository to reclaim space that `forget` released, then verifies a rotating slice of the stored data. This lets a corrupted pack be found weeks before a restore needs it. Design notes are in `docs/operate/backups.md#integrity-check`.

## Key elements
- `maintain()` is the job body.
  - If `$RESTIC_REPOSITORY` is empty, it logs "BACKUP_REPOSITORY is empty: dormant" and returns 0.
  - If `BACKUP_PRUNE` is `true` (the default), it runs `restic_run prune`.
  - It then runs `restic_run check --read-data-subset=<BACKUP_CHECK_SUBSET>`. The subset defaults to `5%`.
- `run_job maintenance maintain` is the entry point. It wraps `maintain` as a job named `maintenance`.

## Relationships
- It sources `/usr/local/lib/backup/common.sh`, a path outside the dependency graph (the graph lists no neighbors). That file supplies `log`, `restic_run` and `run_job`, and presumably sets `RESTIC_REPOSITORY`. The script's own comments say a failure pings the same heartbeat red and the next good backup turns it green again. That behavior is not visible in this file, so it presumably comes from `run_job`.

## Notes
- Set `BACKUP_PRUNE=false` for an append-only repository, because such a repository refuses `prune`.
- Each check reads a different slice of the data (`--read-data-subset`), so coverage builds up over repeated runs. A single run does not check everything.
- The script does not set `set -e` itself. Failure handling is left to `restic_run` and `run_job` in the sourced library.
