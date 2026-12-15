---
source: docker/ensure-deps.sh
source_sha256: 16da9caef7dd677205e715c24a9a25faa43251277eb3caf6ffe45aca1730eee3
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T05:50:33.189840+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/ensure-deps.sh

## Purpose
A POSIX shell script that keeps the `/app/node_modules` volume in sync with the npm lockfile for the dev compose services. Compose mounts `/app/node_modules` as a volume that outlives the container, so it keeps the install from when it was first created. A dependency added later would be missing until this script reinstalls.

## Key elements
- **Lockfile hash check**: computes `sha256sum` of the npm lockfile at the hardcoded `lock_file` path under `/app`.
- **Stamp file**: `/app/node_modules/.package-lock.sha256` holds the hash recorded after the last install. A missing stamp is treated as empty.
- **Match**: if the current hash equals the recorded one, the script exits 0 and does nothing.
- **Mismatch or missing stamp**: prints an `ensure-deps: ... changed, running npm ci` message, then runs `cd /app && npm ci`. It then writes the new hash to the stamp file.
- Runs with `set -eu`, so an `npm ci` failure aborts the script and the stamp is not updated.

## Relationships
No graph neighbors. The comments say it is called by the `app`, `worker` and `cron` dev compose services. The `dev` stage of `docker/Dockerfile` writes the same stamp after its own install, so the first start finds a current stamp and skips the install.

## Notes
- The stamp lives inside `node_modules`, so it shares the volume's lifecycle. Recreating the volume removes the stamp and triggers a reinstall.
- `npm ci` is the same install command the dev image runs.
- Paths are hardcoded to `/app`.
- The stamp is written only after a successful install. A failed `npm ci` therefore retries on the next start.
