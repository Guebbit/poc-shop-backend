---
source: docker/ensure-deps.sh
generated_at: 2026-12-14T09:51:02.590060+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/ensure-deps.sh

## Purpose
A POSIX shell script that keeps `/app/node_modules` in sync with the project's npm lockfile for the dev compose services. Compose mounts `/app/node_modules` as a volume that outlives the container, so a dependency added after the volume was created would be missing. This script detects a changed lockfile and reinstalls.

## Key elements
- **`lock_file`** (`/app/package-lock.json` inside the container): the lockfile whose hash is tracked.
- **`stamp_file`** (`/app/node_modules/.package-lock.sha256`): stores the lockfile's sha256 from the last successful install. It lives inside `node_modules`, so it persists with the volume.
- **`current` / `recorded`**: the lockfile's current `sha256sum` and the contents of the stamp. A missing stamp is treated as empty.
- **Control flow**:
  - If the hashes match, the script exits 0 and does nothing.
  - Otherwise it prints `ensure-deps: package-lock.json changed, running npm ci`, runs `npm ci` in `/app`, then writes the new hash to the stamp.

## Relationships
No graph neighbors. Per its own comments:
- It is called by the `app`, `worker` and `cron` services of the dev compose setup.
- The `dev` stage of `docker/Dockerfile` writes the same stamp after its own install, so the first start finds a current stamp and skips the install.

## Notes
- `set -eu` is on. If `npm ci` fails, the script exits non-zero before the stamp is written, so the next run retries.
- `npm ci` is the same install the dev image runs, and it installs strictly from the lockfile.
- The paths are hard-coded to `/app`, so the script is meant to run inside the container.
