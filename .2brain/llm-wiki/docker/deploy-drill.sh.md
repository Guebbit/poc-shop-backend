---
source: docker/deploy-drill.sh
generated_at: 2026-12-14T09:49:50.681234+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/deploy-drill.sh

## Purpose
An end-to-end drill that proves `docker/deploy.sh` against the real production compose file (`compose.yaml` + `compose.production.yaml`) using a throwaway client with generated secrets. It covers three scenarios: a good first deploy, a broken image that is refused and auto-rolled back, and a second good deploy followed by `--rollback`. Run it with `npm run deploy:drill`. Everything it creates is removed at the end, whatever happened.

## Key elements
- **Setup variables**: `ENGINE` (`CONTAINER_ENGINE`, default `podman`), `CLIENT` (`boilerplate-deploy-drill-$$`), `PORT` (`DEPLOY_DRILL_PORT`, default 3996), `DIR` (`clients/$CLIENT`), `TMP` (a temp dir), and `DEPLOY_TIMEOUT` (default 300).
- `step` / `die`: print a step heading / fail the drill with a message (exit 1).
- `cleanup` (EXIT trap): runs `compose down -v --remove-orphans`, calls `drill_remove_project`, removes every tag in `DRILL_TAGS`, and deletes `TMP`. It prints "DEPLOY DRILL PASSED" only if the exit code is 0 and `PASS` is 1. Setting `DEPLOY_DRILL_KEEP` skips the cleanup.
- `deploy`: runs `docker/deploy.sh "$CLIENT" ...` with `DEPLOY_COMPOSE_OVERLAY` pointing at a labels overlay generated in the temp dir. It stores the exit code in `$deploy_code` instead of aborting.
- `container_of` / `running_image`: find a service's container in the drill stack and the image `app` was created from.
- `assert_running`, `assert_log_tail`, `assert_alive`: check the running image name, the last line of `deploys.log` (event and image), and that `/livez` answers on the loopback port.
- `assert_worker_consuming` / `assert_heavy_worker_consuming`: poll `rabbitmqctl list_queues` in the `queue` container. They require exactly one consumer on `worker.email.send` (the `worker`) and on `worker.image.digest` (the `worker-heavy`).
- `assert_worker_scrape`: runs inside the `worker` container and expects `/observability/metrics` to return 401 without the bearer token and 200 with it, using the token from `/run/secrets/metrics_token`.
- `assert_prune_scoped`: with two fake clients and tiny local images, checks that `prune_images` and `prune_backup_images` (from the sourced prune script) remove only the client's own stale images. Other clients' images and the other drills' unscoped tags must survive.
- `derive`: builds a derived image from `FIRST_IMAGE` with extra Dockerfile lines and registers it for cleanup.
- **Main flow**:
  - Run the prune check.
  - Create the client and overlay.
  - Build and deploy image 1, then assert the log, running image, liveness, labels, and both workers' consumers and scrape.
  - Check that no secret values are in the environment of `app`, `worker`, `worker-heavy`, `cron` and `setup`.
  - Deploy a broken image (`CMD` that exits) and expect exit 1 with an `auto-rollback` log entry.
  - Start deploying a second good image (the content shown ends mid-step).

## Relationships
The dependency graph lists no neighbors for this file. It does call and source other scripts at runtime (`docker/deploy.sh`, `docker/drill-lib.sh`, `docker/deploy-prune.sh`), but these are not tracked as graph relationships.

## Notes
- The script `cd`s to the repo root, so it can be run from anywhere.
- It aborts if `/livez` already answers on the chosen port.
- The first image is built and named by the drill, not by `deploy.sh`. `deploy.sh` tags by git sha, which another stack on the machine may use, and a deploy with no image prunes its client's old `boilerplate-api-<client>` tags.
- The `deploy.sh` prunes only run on the build-here path, which the drill's deploys never take. That is why `assert_prune_scoped` tests them separately.
- The secrets check derives its list from the `*_FILE` env entries. Each secret must be present only as a path, never also as a plain value. The device-cookie check applies only if `src/modules/account` exists.
- Every container is expected to carry the `crew=boilerplate` label, added through the overlay that `deploy.sh` layers on.
- The client directory lives under the gitignored `clients/`.
- Use `DEPLOY_DRILL_KEEP` to keep the client and temp directory for debugging.
