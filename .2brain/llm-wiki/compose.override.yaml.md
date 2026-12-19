---
source: compose.override.yaml
source_sha256: 30a26e0243fa4689956d146dab65093dc90bfc7996d4570627d7ce625e0d0dfb
context_sha256: 55a0d1e06ebf6938eda1092ce8c0b0cb61b2f9de4d6998c55be983bb79ad4d97
generated_at: 2026-12-19T10:22:14.415495+00:00
model: claude-code:claude-sonnet-5-5
---

# compose.override.yaml

## Purpose
The development override for the Compose stack. It is layered over `compose.yaml` and configures the `app` service for local work: the `dev` build target, a bind-mounted source tree with hot reload, a bootstrap command that seeds data, development environment variables, and a liveness healthcheck. It also defines two YAML anchors shared across services.

## Key elements
- **`x-logging` / `&container-logging`**: sets the log driver to `${CONTAINER_LOG_DRIVER:-json-file}`. Podman's default (`journald`) writes no log files, so Alloy would tail nothing. `k8s-file` writes the CRI format that `alloy.logs.config.alloy` parses. Every service needs the same driver, because Alloy scrapes the whole directory.
- **`x-media-env` / `&media-env`**: fixed development S3 settings (`NODE_MEDIA_DRIVER=s3`, endpoint `http://media:3900`, bucket `media`, and a throwaway key pair). The `media` service creates the bucket and key on its first start. The anchor is shared by the app and the three services that digest, thumbnail and sweep images.
- **`app` service**:
  - `build.target: dev`. `context` and `dockerfile` are in `compose.yaml`.
  - `restart: 'on-failure:5'`, so a boot refusal ends as `Exited (1)` instead of looping silently.
  - No published port. The `edge` service takes the API's port and forwards to the app.
  - `environment`:
    - `NODE_ENV=development`, plus the merged `*media-env`.
    - `NODE_TRUST_PROXY_HOPS=1`, because there is one proxy hop (`edge`).
    - Redis URLs: `cache`, and `limits` for rate-limit counters and single-use claims.
    - RabbitMQ URL on `queue`.
    - Three rate-limit settings, `NODE_RATE_LIMIT_MAX` (default 100), `NODE_AUTH_RATE_LIMIT_MAX` (10) and `NODE_AUTH_RATE_LIMIT_ADDRESS_MAX` (30). A shell can override them for E2E runs.
    - Observability and analytics settings: `OTEL_EXPORTER_OTLP_ENDPOINT`, `NODE_SERVICE_NAME`, `NODE_LOKI_HOST`, `NODE_UMAMI_HOST`, `NODE_FARO_COLLECTOR_URL`, `NODE_ANALYTICS_PROVIDER` (default `none`), `NODE_UMAMI_INGEST_HOST` and `NODE_UMAMI_WEBSITE_ID`.
  - `volumes`: `.:/app:Z` as a bind mount, and an anonymous `/app/node_modules` volume.
  - `command`: runs `docker/ensure-deps.sh`, then `npm run db:bootstrap`, then `npm run dev:docker`.
  - `depends_on`: `database` and `media` must be `service_healthy`. `cache`, `limits` and `queue` only need `service_started`.
  - `healthcheck`: a `node -e fetch` call to `/livez` on `${NODE_PORT:-3000}`. The interval is 2m, the timeout 5s, there are 3 retries, and the start period is 30s.
- The file also defines an external scheduler service after `app`. Its content is not covered here.

## Relationships
- **`compose.yaml`**: the base file this one overrides. `app` takes its `context` and `dockerfile` from there. The override adds `target: dev` and the development runtime settings. It refers to services such as `database`, `media`, `cache`, `limits`, `queue` and `edge`, which are defined in the Compose stack.
- **`docker/observability/loki.config.yaml`**: Loki's configuration. The override sets `NODE_LOKI_HOST` to `http://localhost:${LOKI_PORT:-3100}` and standardises log files for Alloy to ship to Loki. The file does not reference `loki.config.yaml` directly.

## Notes
- `NODE_LOKI_HOST`, `NODE_UMAMI_HOST` and `NODE_FARO_COLLECTOR_URL` are declarative host-facing URLs that the health endpoint reports. The app never calls them. `NODE_UMAMI_INGEST_HOST` uses the service name because the API dials it from inside the Compose network.
- Do not redeclare the Mongo connection in `environment`. An entry there would shadow `.env`.
- Never raise the rate-limit variables in a deployed environment.
- `.env` changes need a rebuild to take effect.
- The healthcheck uses Node's `fetch` because the Alpine image has no `curl`.
- The seeder skips a database that already holds data. `db:bootstrap` is meant to be idempotent apart from the seeder, which is guarded as described.
