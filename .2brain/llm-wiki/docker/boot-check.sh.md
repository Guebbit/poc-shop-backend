---
source: docker/boot-check.sh
source_sha256: 4577663f09800a666adb6849b63983fffc7b8fcb9e819f8d8163b446107c9e53
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:49:08.620936+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/boot-check.sh

## Purpose
A smoke test for the production Docker image. It starts the image against a real Mongo container and proves two things unit tests cannot: (1) the web entry and the worker entry both boot under the production (fail-closed) config and answer `/livez`, and (2) the runtime user (`node`) cannot write under `src/`, because the code is root-owned. CI (the `boot` job in `ci.yml`) and developers run the same script, so the check cannot drift.

## Key elements
- **Usage:** `docker/boot-check.sh <image>` (the image argument is required). The image is built beforehand with `docker build -f docker/Dockerfile --target runtime -t boot-check .`.
- **`cleanup` (EXIT trap):** force-removes the app, worker and mongo containers, removes the network and deletes the temp secrets dir, whatever the outcome.
- **Secrets setup:** writes a random 48-byte base64 file for each of eight secrets (`token_access`, `token_refresh`, `totp`, `pii`, `webhook`, `pseudonym`, `metrics`, `device_cookie`) into a temp dir. The dir is `chmod 755` and the files `644`, so the container's `node` user can read them.
- **Mongo container:** runs on a per-run Docker network. Its image reference (pinned by digest) is extracted with `sed` from the first `docker.io/library/mongo:...@sha256:...` line of the repo's compose file.
- **`run_args` array:** the shared environment and mounts for both containers. It mounts the secrets read-only at `/run/secrets`, sets `NODE_ENV=production`, `NODE_DB_URI`, the URL/CORS settings, the `NODE_*_FILE` secret paths, and the legal, shop and VAT settings.
- **App container:** runs the image's default command, publishing `127.0.0.1:${BOOT_CHECK_PORT:-3999}` to container port 3000.
- **Worker container:** runs the same image with `node --import tsx src/worker.ts`.
- **Checks, in order:**
  1. Poll the app's `/livez` with `curl` (up to 45 tries, 2 s apart, about 90 s). On failure, dump the container log and exit 1.
  2. Run a `touch` of a scratch file under the app's `src/` directory inside the app container as the runtime user. The check fails if the touch succeeds.
  3. Poll the worker's `/livez` on `127.0.0.1:3010` from inside the worker container (same retry budget), using a `node` `fetch` one-liner. On failure, dump the worker log and exit 1.

## Relationships
No graph neighbors. The script locates the compose file relative to its own directory to read the pinned Mongo image, and it expects an image built from the `runtime` target of `docker/Dockerfile`. Both are referenced in the script, not through the dependency graph.

## Notes
- Uses `set -euo pipefail`. Resource names carry the script's PID (`$$`) so concurrent runs don't collide.
- Queue and cache are intentionally not started: they degrade gracefully, and `/livez` never touches them.
- The app is deliberately run **without** `--read-only` (unlike the production compose). Otherwise the write check would pass because of the mount, not because of file ownership.
- No broker is configured for the worker, so it consumes nothing. The check only shows that it boots under the production config gate.
- The worker check runs through `docker exec` and `node` because the image has no `curl`. The worker port is the `NODE_WORKER_PORT` default of 3010, which the script does not set.
- The Mongo image extraction relies on the `image:` line format in the compose file. The script's comment says the first `mongo:` line is taken because the three are identical.
