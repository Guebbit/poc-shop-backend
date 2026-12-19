---
source: docker/deploy-prune.sh
source_sha256: 67d8aed7cb0534b7b2850f700e0d028fc6f0e1f5e69815ac32e48e2bd8b2c4c9
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:24:56.750946+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/deploy-prune.sh

## Purpose
Defines the two image-prune routines used during a deploy. `docker/deploy.sh` and `docker/deploy-drill.sh` both source this file. Each routine touches only the current client's repositories (`boilerplate-api-<client>` and `boilerplate-backup-<client>`). A deploy for one client therefore never deletes an image that another client on the same host may need for a rollback. Docs are in `docs/operate/deploy-and-rollback.md`.

## Key elements
- `prune_images()` is for the no-registry path only. It builds the keep list from the third whitespace-separated field of each line in `$log_file`, de-duplicated in first-seen order, and takes the last `$KEEP` entries. It then lists images matching `reference=$IMAGE_REPO` and runs `rmi` on every `$IMAGE_REPO:<tag>` not in the keep list. It never removes `:latest`.
- `prune_backup_images()` removes this client's `$BACKUP_REPO` images except `:latest` and the tag in `BACKUP_IMAGE` (the image this deploy runs).

## Relationships
No graph neighbors. The file only defines functions, and the scripts that source it call them. It expects these variables from the caller: `ENGINE`, `KEEP`, `IMAGE_REPO`, `BACKUP_REPO`, `log_file`, and optionally `BACKUP_IMAGE`.

## Notes
- `ENGINE` is used as a command, so it can be docker or podman. Podman reports local builds as `localhost/<repo>:<tag>`. Both functions strip the `localhost/` prefix before comparing.
- The `reference` filter selects images, then lists every tag of each one. Two clients that built the same sha share one image id, so the other client's tag appears in the listing. The `case "$short" in "<repo>":*)` guard skips anything outside this client's repository.
- `rmi` errors are discarded (`>/dev/null 2>&1 || true`). An image still used by a container can't be removed, so it survives silently, and a failed removal never aborts the deploy.
- `latest` is kept for backup images because the docs tell you to build that tag by hand.
- `prune_images` has no handling for an unset `$log_file`.
