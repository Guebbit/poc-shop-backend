---
source: docker/ensure-deps.sh
source_sha256: 16da9caef7dd677205e715c24a9a25faa43251277eb3caf6ffe45aca1730eee3
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:25:39.817533+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/ensure-deps.sh

## Purpose
A POSIX shell script that keeps `/app/node_modules` in sync with the npm lockfile at `/app` for the dev compose services. Compose mounts `/app/node_modules` as a volume that outlives the container, so it keeps the install from the day it was created. Without this script, a dependency added later would be missing.

## Key elements
- **Lockfile hash check**: computes `sha256sum` of the lockfile (`$lock_file`, in `/app`) and compares it with a stamp stored in `/app/node_modules/.package-lock.sha256`.
- **Match**: exits 0 and does nothing.
- **Missing or different stamp**: prints an `ensure-deps:` message saying the lockfile changed and `npm ci` is running, runs `npm ci` in `/app`, then writes the new hash to the stamp file.
- Runs with `set -eu`. A missing stamp file is tolerated (`cat ... || true`), but a failed `npm ci` aborts the script before the stamp is written.

## Relationships
- Called by the `app`, `worker` and `cron` dev compose services, according to the script's header comment.
- The `dev` stage of `docker/Dockerfile` writes the same stamp after its own install, so the first start finds a current stamp and skips `npm ci`.
- It uses the same install command (`npm ci`) as the dev image.

## Notes
- The stamp lives inside `node_modules`, so it shares the volume's lifetime. Recreating the volume removes the stamp and triggers a reinstall.
- The stamp is written only after `npm ci` succeeds, so a failed install is retried on the next start.
- `npm ci` replaces `node_modules` entirely, so it doesn't merge with the existing install.
