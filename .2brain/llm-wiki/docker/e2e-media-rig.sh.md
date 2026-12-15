---
source: docker/e2e-media-rig.sh
generated_at: 2026-12-14T09:50:53.900416+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/e2e-media-rig.sh

## Purpose
A live end-to-end rig for the S3 image path. It starts Garage as the bucket, a Caddy dev edge on `:3000`, and the backend on `:3001` with `NODE_MEDIA_DRIVER=s3`. It then runs the paired frontend's Cypress image specs against that stack. The compose stack proves this path on its own. This script proves it against the frontend's journeys.

Usage:
- `bash docker/e2e-media-rig.sh` runs the five default image specs.
- `E2E_SPEC=<glob> bash docker/e2e-media-rig.sh` runs other specs.

## Key elements
- **Config resolution**: `ENGINE` is `CONTAINER_ENGINE`, defaulting to `podman`. `FRONTEND` comes from `FRONTEND_PATH`, then `.env`, then `../boilerplate-vue-frontend`. `E2E_APP_PORT` comes from the environment, then `.env`, then 8085, and is exported. `LOGS` is `E2E_MEDIA_RIG_LOGS` or a temp dir.
- **`SPECS`**: the default five specs are a product upload, a user picture upload, and three journeys (browse the catalogue, buy again, my details/picture). `E2E_SPEC` overrides them.
- **`image_in`**: reads the pinned image for a given name from a compose file with `sed`.
- **`teardown`** (trapped on `EXIT`): kills the backgrounded process groups, then force-kills them. It then runs `rm -f -v` on the fixed container names and prints the logs location.
- **`die`** and **`wait_for`**: `die` prints `E2E MEDIA RIG FAILED` and exits 1. `wait_for` retries a command once per second up to N seconds.
- **Port check**: uses `ss` to refuse to start if any required port is already listening.
- **Backing services**: Mongo (initiated as replica set `rs0`), Redis, RabbitMQ and Mailpit, all as `boilerplate-e2e-media-*` containers bound to 127.0.0.1.
- **Garage**: `--single-node --default-bucket` creates the `media` bucket and a dev key from env vars. It mounts `docker/garage.toml`.
- **Exported env**: points the backend, workers and frontend reset at the S3 driver, RabbitMQ, Redis rate limiting, SMTP to Mailpit, and the frontend URL/CORS.
- **Fixture sync**: `npm run host -- db:sync-media` uploads `public/images/system/*` into the bucket.
- **Edge**: Caddy on the host network, using `docker/proxy/edge.dev.Caddyfile`, bound to loopback.
- **Backend and workers**: `e2e:live`, `e2e:worker` and `e2e:worker:heavy` run via `npm run host` under `setsid`. The script waits up to 300s for `/livez` through the edge.
- **Proof step**: fetches `/images/system/pending.png` through the edge, using the fixture `public/images/system/pending.png`, and checks that:
  - it returns 200 and is byte-identical to `public/images/system/pending.png`;
  - it has no `x-request-id` header, which means Garage served it and not the app;
  - the host's LAN address refuses connections on `:3000`.
- **Frontend run**: `cd`s into the frontend, sets `LIVE_RESET_COMMAND` (restore and scenario via the edge), `MAILPIT_URL`, `E2E_PAYMENT_WEBHOOK_SECRET` and `E2E_SPEC`, then runs `npm run test:e2e:live`.

## Relationships
This file has no graph neighbors. It is a standalone entry-point script, run by hand from the repo root. It drives the paired frontend repo through that repo's `test:e2e:live` script, and it calls the backend's npm scripts `host`, `db:sync-media`, `e2e:live`, `e2e:worker` and `e2e:worker:heavy`.

## Notes
- Run it alone. It binds the live stack's ports: 27017, 6379, 5672, 15672, 1025, 8025, 3000, 3001, 3900, 3902, 3010, 3011 and the e2e app port. It aborts if any is busy.
- Teardown removes only the exact container names, never a prune, so a storage suite's Garage can survive. Containers carry the label `crew=boilerplate`.
- The script runs from the repo root (`cd "$(dirname "$0")/.."`) and then changes into the frontend for the final step.
- Logs for each process (`sync-media.log`, `e2e-live.log`, etc.) go to `$LOGS`.
- The Mongo replica set is initiated with host `127.0.0.1:27017`.
- The proof step's `x-request-id` check is what distinguishes bucket-served from app-served images. The app would also return 200 from its `public/` copy.
