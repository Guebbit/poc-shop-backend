---
source: docker/e2e-media-rig.sh
<<<<<<< HEAD
generated_at: 2026-12-15T05:50:22.114418+00:00
=======
source_sha256: 5c8f0fe7c6266f64ca741ee68cf4f3d79852956ead962d59ecbe3c9f2867c174
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T05:57:44.239187+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/e2e-media-rig.sh

## Purpose
<<<<<<< HEAD
A live end-to-end rig for the S3 image path. It starts Garage as the bucket, a Caddy dev edge on `:3000`, and the backend behind it on `:3001` with `NODE_MEDIA_DRIVER=s3`. It then runs the paired frontend's Cypress image specs. The compose stack proves this path on its own. This script proves it against the frontend's journeys. It is meant to run alone, because it takes over the live stack's ports.

## Key elements
- **Config and env**: `ENGINE` defaults to `podman` (override with `CONTAINER_ENGINE`). `FRONTEND` comes from `FRONTEND_PATH`, then `.env`, then `../boilerplate-vue-frontend`. `E2E_APP_PORT` comes from the environment, then `.env`, then 8085. `LOGS` defaults to a temp dir (`E2E_MEDIA_RIG_LOGS`). `SPECS` defaults to five image specs and is overridable with `E2E_SPEC`.
- **`image_in`**: reads the pinned `docker.io/<name>:<tag>` image from a compose file with `sed`.
- **`teardown`** (EXIT trap): kills the backend process groups, then force-removes the containers by exact name: `boilerplate-e2e-media`, `boilerplate-e2e-edge`, and the four `boilerplate-e2e-media-*` backing services. It never prunes.
- **`die`**: prints `E2E MEDIA RIG FAILED: ...` and exits 1.
- **`wait_for`**: retries a command once a second for up to N seconds.
- **Port check**: refuses to start if any rig port is already listening (checked with `ss`).
- **Startup sequence**:
  1. Starts Mongo (replica set `rs0`, initiated via `mongosh`), Redis, RabbitMQ and Mailpit.
  2. Starts Garage with `--single-node --default-bucket`, using dev keys, bucket `media`, and loopback-only ports 3900 and 3902.
  3. Exports the `NODE_*` and `E2E_*` environment for the S3 driver, CORS and frontend URL, RabbitMQ, rate limits, SMTP and webhook settings.
  4. Runs `npm run host -- db:sync-media` to copy the `public/images/system/*` fixtures into the bucket.
  5. Starts Caddy on the host network, bound to `127.0.0.1:3000`.
  6. Starts `e2e:live`, `e2e:worker` and `e2e:worker:heavy` under `setsid`, with logs in `$LOGS`. It waits up to 300s for `/livez` through the edge.
- **Proof step**: fetches the `pending.png` fixture (`/images/system/pending.png` as a URL path) through the edge and checks that it is byte-identical to `public/images/system/pending.png`. It checks that the response has no `x-request-id` header, which shows the bytes came from the bucket and not the app. It also checks that the edge refuses connections on the host's LAN address.
- **Frontend run**: `cd`s into the frontend, sets `LIVE_RESET_COMMAND` (restore and scenario endpoints through the edge), `MAILPIT_URL`, `E2E_PAYMENT_WEBHOOK_SECRET` and `E2E_SPEC`, then runs `npm run test:e2e:live`.

## Relationships
No graph neighbors. The script is self-contained in the dependency graph. At run time it calls the backend's `npm run host -- ...` scripts and the paired frontend's `test:e2e:live` script, and it reads `.env` for `FRONTEND_PATH` and `E2E_APP_PORT`.

## Notes
- All containers carry the label `crew=boilerplate` and are removed by exact name, including on failure. A separate storage suite's Garage may be running, and the rig must not touch it.
- The Garage keys and secrets are throwaway dev values, the same ones the compose `media` service uses.
- Everything binds to `127.0.0.1`. The edge uses host networking.
- Logs for `sync-media`, `e2e:live` and the workers go to `$LOGS`, and the path is printed at teardown.
- The script `cd`s to the repo root first and later into the frontend directory.
=======
A standalone live end-to-end rig for the S3 image path. It starts Garage as the bucket, the dev Caddy edge on :3000 and the backend on :3001 with `NODE_MEDIA_DRIVER=s3`. It then runs the paired frontend's Cypress image specs against that stack. The compose stack already proves this path on its own. This script proves it against the frontend's Cypress journeys.

## Key elements
- **Config resolution**: `ENGINE` defaults to `podman` (override with `CONTAINER_ENGINE`). `FRONTEND` comes from `FRONTEND_PATH`, then `.env`, then `../boilerplate-vue-frontend`. `E2E_APP_PORT` comes from the environment, then `.env`, then 8085, and is exported. `E2E_MEDIA_RIG_LOGS` sets the log directory, which defaults to a `mktemp -d`. `E2E_SPEC` overrides the specs. By default it runs two frontend specs: an upload spec and a user-picture spec.
- `image_in`: reads the pinned image for a given repo from a compose file with `sed`, so the rig uses the same image versions as compose.
- `teardown` (EXIT trap): kills the backgrounded process groups (TERM, then KILL), then force-removes the containers by exact name. It never prunes.
- `die` / `wait_for`: `die` prints an `E2E MEDIA RIG FAILED:` message and exits 1. `wait_for` retries a command once per second for up to N seconds.
- **Port preflight**: checks the stack's fixed ports with `ss` and refuses to start if any is busy.
- **Backing services**: Mongo (initiated as replica set `rs0`), Redis, RabbitMQ and Mailpit, all bound to 127.0.0.1.
- **Garage**: runs `server --single-node --default-bucket`, creating bucket `media` and a throwaway dev key. The config is mounted from a Garage config file in `docker/`.
- **Env exports**: the `NODE_*` variables for the S3 driver, CORS and frontend URL, RabbitMQ, rate limits, SMTP to Mailpit, and the webhook sink.
- **Fixture sync**: `npm run host -- db:sync-media` pushes the fixture images in `public/images/system/` into the bucket.
- **Edge**: Caddy on the host network, with a dev Caddyfile mounted and `EDGE_*` env set.
- **Backend processes**: `e2e:live`, `e2e:worker` and `e2e:worker:heavy` run via `setsid npm run host --`, with logs in `$LOGS`. The script waits up to 300s for `/livez` through the edge.
- **Proof step**: fetches the `pending.png` fixture through the edge (`/images/system/`) and checks it is byte-identical to `public/images/system/pending.png`. It checks that the response has no `x-request-id` header, which shows the bytes came from the bucket and not the app. It also checks that the edge refuses connections on the host's LAN address.
- **Frontend run**: sets `LIVE_RESET_COMMAND` (restore and scenario endpoints through the edge) and `MAILPIT_URL`, then runs `npm run test:e2e:live` in the frontend directory.

## Relationships
No graph neighbors. It reads these files directly:
- The compose files, for image pins.
- A Garage config and a dev Caddyfile under `docker/`, which it mounts.
- `.env`, for `FRONTEND_PATH` and `E2E_APP_PORT`.
- The paired frontend repo's `test:e2e:live` script.
- The backend's npm scripts `db:sync-media`, `e2e:live`, `e2e:worker` and `e2e:worker:heavy`.

## Notes
- Run it alone. It takes the live stack's ports (27017, 6379, 5672, 15672, 1025, 8025, 3000, 3001, 3900, 3902, 3010, 3011 and the e2e app port) and aborts if any is busy. The preflight loop does not check 3010 and 3011 as ports of its own, so only the 3000 and 3001 listeners in that list are guarded alongside the others it names.
- Containers are named `boilerplate-e2e-*` and labelled `crew=boilerplate`. Teardown removes only those exact names, because a storage suite's Garage may be running.
- The Garage RPC secret and S3 key are throwaway dev values, matching those in compose's `media` service.
- Mongo, Garage and the edge all use fixed loopback addresses. The edge deliberately binds 127.0.0.1 only.
>>>>>>> core
