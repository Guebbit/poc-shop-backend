---
source: docker/deploy-drill.sh
generated_at: 2026-12-15T05:49:54.321785+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/deploy-drill.sh

## Purpose
An end-to-end drill that proves `docker/deploy.sh` against the real production compose file using a throwaway client. It checks that a good deploy succeeds, that a broken image is refused and auto-rolled back, and that `--rollback` restores the earlier image. It also checks the worker, secret and prune behavior around those deploys. Run it with `npm run deploy:drill`. The docs are at `docs/operate/deploy-and-rollback.md#the-drill`.

## Key elements
- **Setup variables**: `ENGINE` (`CONTAINER_ENGINE`, default `podman`), `CLIENT` (`boilerplate-deploy-drill-$$`), `PORT` (`DEPLOY_DRILL_PORT`, default 3996), `DIR` (`clients/$CLIENT`), and `DEPLOY_TIMEOUT` (default 300).
- **`cleanup` (EXIT trap)**:
  - It runs `compose down -v --remove-orphans`, calls `drill_remove_project`, removes every tag in `DRILL_TAGS`, and deletes the tmp dir.
  - It prints `DEPLOY DRILL PASSED` only if the exit code is 0 and `PASS` is 1.
  - `DEPLOY_DRILL_KEEP` skips the teardown.
- **`deploy`**: Runs `docker/deploy.sh "$CLIENT" ...` with `DEPLOY_COMPOSE_OVERLAY` pointing at a labels overlay in the tmp dir. It stores the exit code in `$deploy_code` rather than aborting.
- **`derive`**: Builds a derived image from `FIRST_IMAGE` plus extra Dockerfile lines, and registers the tag for cleanup.
- **Helpers**:
  - `step` and `die` print the step heading and the failure message.
  - `container_of` and `running_image` look up a service's container and its image.
- **Assertions**:
  - `assert_running` and `assert_log_tail` check which image runs and what the last line of the client's deploy log says.
  - `assert_alive` checks that `/livez` answers on the published port.
  - `assert_worker_consuming` and `assert_heavy_worker_consuming` use `rabbitmqctl list_queues` to check that `worker.email.send` and `worker.image.digest` each have exactly one consumer. They poll up to 15 times.
  - `assert_worker_scrape` runs inside the worker container. It expects 401 on `/observability/metrics` without the token and 200 with the bearer token.
  - `assert_prune_scoped` sources `docker/deploy-prune.sh` and runs `prune_images` and `prune_backup_images` for client A. It checks that client B's images and the other drills' unscoped images survive, and that A's stale images are removed.
- **Flow**:
  1. Check that the prunes are scoped.
  2. Create the client with `drill_make_client` and `drill_overlay`.
  3. Deploy 1 builds `boilerplate-api:deploy-drill-$$`. It checks the log entry `deploy`, the running image, `/livez`, the labels, the worker consumers and the scrape.
  4. Check that no secret values appear in the environment of `app`, `worker`, `worker-heavy`, `cron` and `setup`.
  5. Deploy 2 uses a broken image whose CMD exits. It expects exit code 1, an `auto-rollback` log entry, and the first image running again.
  6. Deploy 3 uses a second good image. The drill then tests `--rollback`, but that part of the script is not visible in the portion shown.

## Relationships
This file has no graph neighbors. It refers to other files by path at run time:
- It calls `docker/deploy.sh`, the script under test.
- It sources `docker/drill-lib.sh` for `drill_container_of`, `drill_make_client`, `drill_overlay`, `drill_assert_labelled` and `drill_remove_project`.
- It sources `docker/deploy-prune.sh` inside `assert_prune_scoped`.
- It passes the production compose files, `compose.yaml` and `compose.production.yaml`, to `compose`.
- It writes into `clients/<name>/`, which is gitignored, and reads the `.env` and the deploy log there.

## Notes
- Each client gets a unique name through `$$`, so concurrent runs and leftover containers can be traced. Every container carries the `crew=boilerplate` label via the overlay.
- The drill builds and names its own image because `deploy.sh` would otherwise tag by git sha, and a deploy with no image prunes the client's old `boilerplate-api-<client>` tags. `deploy.sh` runs the prunes only on the build-here path, so the drill tests them separately.
- The secrets check requires `NAME_FILE` variables to be present. It also fails if the plain `NAME` appears in the environment, so no tier keeps its own list of secret names. The `NODE_DEVICE_COOKIE_SECRET_FILE` check runs only if `src/modules/account` exists.
- The script aborts if `/livez` already answers on the chosen port.
- Local builds show up as `localhost/<name>`, so `assert_running` matches the image name by suffix.
