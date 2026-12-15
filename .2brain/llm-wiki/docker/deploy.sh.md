---
source: docker/deploy.sh
source_sha256: 50db5de193a051ece23226ddc05ce3b2c2c6326c2cae91ce1bef2c669b043e39
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:50:19.958546+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/deploy.sh

## Purpose
Deploys one client's production compose stack, waits until it is verifiably healthy, and automatically reverts to the previous good image if it is not. It exists because `podman-compose` `up --wait` can exit 0 for crashed or unhealthy containers, so health is polled from `inspect` instead. Every good state is appended to the client's `deploys.log`, which is the sole record of what to roll back to.

## Key elements
- **Usage:** `docker/deploy.sh <client> [image]` deploys. With no image, it builds `app` locally and tags it `boilerplate-api-<client>:<git sha>`, adding `-dirty` if the tree has changes. `docker/deploy.sh <client> --rollback` re-runs the previous good image without `setup`.
- **Exit codes:** 0 means good. 1 means the new image failed and the previous one is running again. 2 means nothing healthy is running. 64 means bad usage or a missing per-client `.env` file.
- **Environment:**
  - `CONTAINER_ENGINE`: `podman` (default) or `docker`.
  - `DEPLOY_TIMEOUT`: seconds to wait for health (default 240).
  - `DEPLOY_KEEP`: number of local images kept (default 5). Declared as `KEEP` in this file but not used here; it is presumably consumed by the sourced prune script.
  - `DEPLOY_COMPOSE_OVERLAY`: an extra compose file layered last, a hook for drill scripts only.
  - `COMPOSE_PROFILES`: read by compose; `backup` makes the deploy also build and check the backup image.
- `compose()`: runs `$ENGINE compose` with the client's env file and `-f compose.yaml -f compose.production.yaml`. The explicit `-f` flags stop `compose.override.yaml` (the dev stack) from loading.
- `service_active()` / `active_services`: ask `compose config --services` which services the active profiles include, for example whether `backup` is on.
- `build_sha()`: the short git sha, with `-dirty` appended when the tree is not clean.
- `container_of()` / `state_of()`: find a service's container by compose labels and print `<status> <exit> <restarts> <health>`.
- `probe_ready()`: runs `fetch('/readyz')` inside `app` with `node -e`, because the image has no curl.
- `wait_healthy <full|partial>`: polls every 3s until the timeout.
  - `full` also requires `setup` to have exited 0, plus `backup` when its profile is active.
  - `partial` is used for rollbacks and checks only `app`, `worker`, `worker-heavy` and `cron`.
  - It fails immediately on any restart, an exited, dead or removing container, or an unhealthy one.
  - Success also requires `/readyz` to answer.
- `record()`, `current_good()`, `previous_good()`: write to and read `deploys.log`, whose lines are `<UTC time> <deploy|auto-rollback|rollback> <image>`. The previous good image is the newest log entry that differs from the current one.
- `run_previous()`: `compose up -d --no-build --no-deps` for `app worker worker-heavy cron` only, so the data is never touched.
- `show_logs()`: prints the last 40 log lines of each service, plus the database's health-probe output.

## Relationships
None of this file's graph neighbors are listed. It is self-contained in the dependency graph. Outside the graph, it sources a prune helper that provides `prune_images` and `prune_backup_images`. These are called after a successful deploy: `prune_images` only when no explicit image was given, and `prune_backup_images` only when a backup image was built.

## Notes
- The script `cd`s to the repo root, so it can be run from anywhere.
- The client name must match `^[a-z0-9]+([_-][a-z0-9]+)*$`, so it is a valid image-name component. Image and backup repos are per client, so pruning never removes an image another client could roll back to.
- With an explicit image, it is pulled only if it is not already on the host. The backup image is always built locally and tagged with the sha.
- `compose up` failing does not abort the script. It prints logs and falls through to `wait_healthy`, which takes the normal failure path.
- On failure with no earlier entry in the log, it exits 2 without a rollback.
- `APK_REFRESH` is set to the ISO week (`%G-W%V`) as a cache key, so images rebuilt in a new week pick up fresh OS package fixes.
- An explicit rollback records `rollback`. An automatic one records `auto-rollback` and exits 1.
