---
source: docker/e2e-media-rig.sh
source_sha256: 23629d0c8495217829e5baab290f1cbd2031a8d439d47fcbb815bea48eb2dae9
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:25:28.004351+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/e2e-media-rig.sh

## Purpose
A bash script that runs the frontend's Cypress image specs against the s3 media path. It starts Garage as the bucket, a Caddy dev edge on `:3000`, and the backend on `:3001` with `NODE_MEDIA_DRIVER=s3`. The compose stack proves this path on its own. This script proves it against the frontend's live e2e journeys. Docs: `docs/build/docker-and-podman.md`.

## Key elements
- **Config resolution**: `ENGINE` is `CONTAINER_ENGINE` or `podman`. `FRONTEND` comes from `FRONTEND_PATH`, then `.env`, then `../boilerplate-vue-frontend`. `E2E_APP_PORT` comes from the environment, then `.env`, then `8085`, and is exported. `LOGS` is `E2E_MEDIA_RIG_LOGS` or a temp dir.
- **`SPECS`**: defaults to five image specs (product upload, user upload, catalogue browse, buy-again, my-picture). `E2E_SPEC` overrides it.
- **`image_in`**: reads the pinned image for a registry path out of a compose file with `sed`.
- **`teardown`** (EXIT trap): kills the process groups it started, then force-removes the containers by exact name. It never prunes.
- **`die`** and **`wait_for`**: `die` prints a failure message and exits 1. `wait_for` polls a command once a second for up to N seconds.
- **Port preflight**: refuses to start if any of the rig's ports is already listening.
- **Backing services**: Mongo (single-node replica set `rs0`, initiated via `mongosh`), Redis, RabbitMQ and Mailpit, all bound to loopback.
- **Garage**: runs `--single-node --default-bucket` with a `media` bucket and throwaway dev keys. It mounts `docker/garage.toml`.
- **Exported env**: `NODE_*` settings for the s3 driver, CORS and frontend URL, RabbitMQ, rate limits, SMTP and payment webhook. They are shared by the backend, the workers and the frontend reset.
- **Fixture sync**: `npm run host -- db:sync-media` pushes `public/images/system/*` into the bucket.
- **Edge**: Caddy on the host network and loopback, using `docker/proxy/edge.dev.Caddyfile`, with `EDGE_*` env vars.
- **Backend processes**: `e2e:live`, `e2e:worker` and `e2e:worker:heavy` run under `setsid` with logs in `$LOGS`. The script waits up to 300s for `/livez` through the edge.
- **Proof step**: fetches `pending.png` through the edge and checks that it matches the file in `public/` byte for byte. It checks that the response has no `x-request-id`, which shows it came from the bucket and not the app. It also checks that the edge refuses connections on the host's LAN address.
- **Spec run**: `cd`s into the frontend, sets `LIVE_RESET_COMMAND` (restore and scenario calls through the edge), `MAILPIT_URL`, `E2E_PAYMENT_WEBHOOK_SECRET` and `E2E_SPEC`, then runs `npm run test:e2e:live`.

## Relationships
This file has no dependency-graph neighbors. It is a standalone entry point. It shells out to npm scripts in the backend (`host`, `db:sync-media`, `e2e:*`) and in the paired frontend (`test:e2e:live`).

## Notes
- Run it alone. It takes the live stack's ports (27017, 6379, 5672, 15672, 1025, 8025, 3000, 3001, 3900, 3902, 3010, 3011 and `E2E_APP_PORT`) and aborts if any is busy.
- All containers are named `boilerplate-e2e-*` and labelled `crew=boilerplate`. Teardown removes only these names, so a separate storage suite's Garage is left alone.
- The Garage keys are throwaway dev values, the same ones the compose `media` service uses.
- The script exits on the first failure, and teardown runs even then. Logs are kept in `$LOGS`.
- The "not from the app" check relies on the app setting `x-request-id` on every response and Garage not setting it.
