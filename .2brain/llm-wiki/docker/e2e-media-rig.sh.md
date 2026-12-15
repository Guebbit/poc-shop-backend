---
source: docker/e2e-media-rig.sh
generated_at: 2026-12-15T05:50:22.114418+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/e2e-media-rig.sh

## Purpose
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
