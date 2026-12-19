---
source: docker/deploy-drill.sh
generated_at: 2026-12-19T10:24:46.804617+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/deploy-drill.sh

## Purpose
End-to-end drill of `docker/deploy.sh` against the real production compose file, using a throwaway client with generated secrets. It checks three things. A good deploy works. A broken image is refused and auto-rolled back. A later `--rollback` restores the earlier image. It also checks that the worker containers consume their queues and that the prune helpers stay scoped to one client. Run it with `npm run deploy:drill`. The docs are in `docs/operate/deploy-and-rollback.md#the-drill`.

## Key elements
- **Setup**
  - The script runs under `set -euo pipefail` from the repo root.
  - The container engine is `CONTAINER_ENGINE`, defaulting to `podman`.
  - The client is named `boilerplate-deploy-drill-$$` and lives in `clients/<name>`.
  - The port is `DEPLOY_DRILL_PORT`, default 3996.
  - `DEPLOY_TIMEOUT` defaults to 300.
- **`cleanup` (EXIT trap)**
  - Runs `compose down -v --remove-orphans`, then `drill_remove_project`.
  - Force-removes every tag in `DRILL_TAGS`, then deletes the temp dir.
  - Prints `DEPLOY DRILL PASSED` only if the exit code is 0 and `PASS` is 1.
  - Setting `DEPLOY_DRILL_KEEP` skips the cleanup and keeps the client and temp dir.
- **`step`, `die`**: print a heading, or fail the drill with `DEPLOY DRILL FAILED: ...`.
- **`deploy`**: runs `docker/deploy.sh "$CLIENT" ...` with `DEPLOY_COMPOSE_OVERLAY` pointing at a labels overlay in the temp dir. It stores the exit code in `$deploy_code` instead of aborting.
- **`container_of`, `running_image`**: look up a service's container id and the image `app` runs.
- **`assert_running`, `assert_log_tail`, `assert_alive`**
  - `assert_running` checks the `app` image name suffix.
  - `assert_log_tail` checks that the last line of `deploys.log` has the expected event and image suffix.
  - `assert_alive` checks that `/livez` answers on the loopback port.
- **`assert_worker_consuming`, `assert_heavy_worker_consuming`**: poll `rabbitmqctl list_queues` inside the `queue` container. They require exactly one consumer on `worker.email.send` (`worker`) and on `worker.image.digest` (`worker-heavy`).
- **`assert_worker_scrape`**: runs Node inside the worker container. `/observability/metrics` must return 401 without the bearer token and 200 with the token from `/run/secrets/metrics_token`.
- **`assert_prune_scoped`**
  - Builds tiny local images for two clients plus the unscoped names that other drills use.
  - Sources `docker/deploy-prune.sh` and runs `prune_images` and `prune_backup_images` for client A.
  - Verifies that only A's stale images are removed.
- **`derive`**: builds a derived image from the first image plus extra Dockerfile lines, and registers the tag for cleanup.
- **Drill flow**
  1. Prune-scope check.
  2. Create the client with `drill_make_client` and `drill_overlay`.
  3. Deploy 1: build the image here, deploy it, then check the log, the running image, `/livez`, labels, both workers and the scrape.
  4. Env check: for `app`, `worker`, `worker-heavy`, `cron` and `setup`, `*_FILE` variables must be present and the plain secret values must be absent.
  5. Deploy 2: a broken image (`CMD` exits 1) must make `deploy.sh` exit 1, log `auto-rollback` and restore the first image.
  6. Deploy 3: a second good image, then the `--rollback` step. The shown content ends partway through this step.

## Relationships
This file has no neighbors in the dependency graph. It is a standalone entry point, run through the `npm run deploy:drill` script. At run time it invokes `docker/deploy.sh`, the script under test. It also sources `docker/drill-lib.sh` and `docker/deploy-prune.sh`, and it runs compose with `compose.yaml` and `compose.production.yaml`.

## Notes
- Every container must carry `crew=boilerplate`, supplied by the overlay `deploy.sh` layers on. A leftover container can then be traced to its owner.
- The first image is built and named by the drill, not by `deploy.sh`. This avoids git-sha tag collisions with other stacks and avoids `deploy.sh` pruning the client's old tags.
- `deploy.sh` runs the prunes only on its build-here path, which the drill's deploys never take. That is why the prune scope is tested directly.
- The drill refuses to run if `/livez` already answers on the chosen port.
- The device-cookie secret check runs only when `src/modules/account` exists.
- Queue consumer checks poll up to 15 times at 2 s intervals, because the queue is declared only once its consumer binds.
- The client directory is gitignored under `clients/`.
