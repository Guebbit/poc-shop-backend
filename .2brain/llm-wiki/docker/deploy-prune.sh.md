---
source: docker/deploy-prune.sh
generated_at: 2026-12-15T05:50:04.056009+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/deploy-prune.sh

## Purpose
A sourced helper (not run directly) holding the two image prunes used by `docker/deploy.sh` and `docker/deploy-drill.sh`. Both prunes only touch the current client's repositories (`boilerplate-api-<client>`, `boilerplate-backup-<client>`), so deploying one client never deletes an image another client on the same host might roll back to. Docs: `docs/operate/deploy-and-rollback.md`.

## Key elements
- `prune_images()`: for the no-registry path only. It builds the keep list from the third whitespace-separated column of `$log_file`, de-duplicated in first-seen order, and takes the last `$KEEP` entries. It then lists local images filtered by `reference=$IMAGE_REPO` and removes any `<IMAGE_REPO>:<tag>` not in the keep list. It never removes `:latest`.
- `prune_backup_images()`: removes this client's `$BACKUP_REPO` images except `:latest` and the tag equal to `BACKUP_IMAGE`, which is optional and defaults to empty.

## Relationships
No dependency-graph neighbors. According to its header comments, it is sourced by `docker/deploy.sh` and `docker/deploy-drill.sh`; the graph does not record this. The caller must supply `ENGINE`, `KEEP`, `IMAGE_REPO`, `BACKUP_REPO` and `log_file`, plus optionally `BACKUP_IMAGE`.

## Notes
- Podman reports local builds as `localhost/<repo>:<tag>`. Both functions strip the `localhost/` prefix before comparing, but pass the original name to `rmi`.
- The `reference` filter matches images, then lists every tag of each. Two clients that built the same sha share one image id, so the other client's tags appear in the output. The `case` statement skips any tag not in this client's repository.
- All `rmi` errors are silenced (`>/dev/null 2>&1 || true`). An image still used by a container can't be removed, so it survives without failing the deploy.
- `:latest` is kept in both prunes. For backup images this is because the docs tell you to build that tag by hand.
