---
source: docker/deploy-prune.sh
generated_at: 2026-12-14T09:50:00.601271+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/deploy-prune.sh

## Purpose
A sourced shell library holding the two image prunes used by `docker/deploy.sh` and `docker/deploy-drill.sh`. Both prunes act only on the current client's repositories (`boilerplate-api-<client>`, `boilerplate-backup-<client>`), so one client's deploy never deletes an image another client on the same host might roll back to. Docs: `docs/operate/deploy-and-rollback.md`.

## Key elements
- `prune_images` — for the no-registry path only. It builds the keep-list from the deploy log (`log_file`): third column, deduplicated, last `$KEEP` entries. It then lists local images matching `$IMAGE_REPO` and runs `rmi` on every tag of this repository that is not in the keep-list. `:latest` is always kept.
- `prune_backup_images` — lists local images matching `$BACKUP_REPO` and removes all of its tags except `:latest` and `BACKUP_IMAGE` (the image this deploy runs; optional, defaults to empty).

## Relationships
No graph neighbors. The comment header says it is sourced by the deploy scripts `deploy.sh` and `deploy-drill.sh` in the same directory. The caller must provide `ENGINE`, `KEEP`, `IMAGE_REPO`, `BACKUP_REPO` and `log_file`, and optionally `BACKUP_IMAGE`.

## Notes
- The `reference` filter selects images and then lists every tag of each. Two clients that built the same sha share one image id, so the other client's tag appears in the output too. The `case "$short" in "<REPO>":*` guard skips any tag outside this repository.
- Podman reports local builds as `localhost/<repo>:<tag>`. The scripts strip that prefix with `${image#localhost/}` before comparing to the log, which names images without it. The original, unstripped name is passed to `rmi`.
- `rmi` output and failures are suppressed (`>/dev/null 2>&1 || true`). An image still used by a container can't be removed and is silently left in place.
- `:latest` of the backup repo is kept because the docs tell operators to build it by hand.
- `$ENGINE` is expanded unquoted, so it may be a multi-word command.
