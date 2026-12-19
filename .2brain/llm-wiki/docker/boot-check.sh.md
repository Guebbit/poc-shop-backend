---
source: docker/boot-check.sh
source_sha256: a7c6e7dd22d42f488c509b9f00d19eb0cb7081161f463f354da6e133e958cf78
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:24:04.783537+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/boot-check.sh

## Purpose
A smoke test for the production Docker image. It boots the image against a real Mongo container and checks two things a unit test can't: the web entry and the worker entry both start under the production config and answer `/livez`, and the runtime `node` user cannot write under `src/` because the code is root-owned. CI and developers run the same script, so the check can't drift between them.

## Key elements
- **Usage**: `docker build -f docker/Dockerfile --target runtime -t boot-check . && docker/boot-check.sh boot-check`. The single required argument is the image name. `BOOT_CHECK_PORT` (default `3999`) sets the host port bound to the app's port 3000 on `127.0.0.1`.
- **`cleanup` (EXIT trap)**: force-removes the app, worker and mongo containers, removes the network, and deletes the temp secrets directory, whatever the outcome. Resource names carry the script's PID (`$$`) as a suffix.
- **Secrets**: generates random base64 secret files for each `NODE_*_FILE` variable (`token_access`, `token_refresh`, `totp`, `pii`, `webhook`, `pseudonym`, `metrics`, `device_cookie`). They are made world-readable so the container's `node` user can read them, and are mounted read-only at `/run/secrets`.
- **Mongo**: starts on a dedicated Docker network. The image reference is extracted with `sed` from the first pinned `docker.io/library/mongo:...@sha256:...` line in the production compose file.
- **`run_args`**: the shared environment for both containers. It sets `NODE_ENV=production`, the DB URI, URL/CORS settings, the secret file paths, and the legal/shop identity variables.
- **App container**: runs the image's default command. The script polls `http://127.0.0.1:$port/livez` from the host with `curl`, every 2 s for up to 45 tries (about 90 s).
- **Write check**: `docker exec` tries to `touch` a marker file under the app's `src/` directory. The script fails if the touch succeeds.
- **Worker container**: runs `node --import tsx src/worker.ts`. The script polls its loopback `/livez` on port 3010 by running `node -e fetch(...)` inside the container, for the same 45 tries.
- On any timeout, the script prints the container's logs to stderr and exits 1.

## Relationships
No graph neighbors; the script is standalone. It expects an image built from `docker/Dockerfile` with target `runtime`.

## Notes
- The app container deliberately runs without `--read-only`, unlike the production compose. That flag would make the write check pass trivially, and the check is meant to test file ownership.
- Queue and cache are intentionally not provisioned. They degrade gracefully, and `/livez` never touches them.
- No broker is configured for the worker, so it consumes nothing. The check only shows that it boots under the production config gate.
- The worker's check runs through `docker exec` because the image has no `curl`. The worker listens on `NODE_WORKER_PORT` (default 3010), which is separate from the API's port 3000.
- The script uses `set -euo pipefail`. The Mongo image extraction depends on the compose file's line format (`image: docker.io/library/mongo:<tag>@sha256:<hex>`).
- The worker's `/livez` check runs after the write check, so the worker has already been starting for a while by then.
