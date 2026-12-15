---
source: compose.override.yaml
source_sha256: 30a26e0243fa4689956d146dab65093dc90bfc7996d4570627d7ce625e0d0dfb
context_sha256: 5f8aaf408e18cab8c9889040695a5e06c1400ebd5b1d5c53022d7121b0d9a18b
generated_at: 2026-12-14T09:46:37.603290+00:00
model: claude-code:claude-sonnet-5-5
---

# compose.override.yaml

## Purpose
Development-time Compose override layered on top of `compose.yaml`. It configures the `app` (Node API) service for local development: a `dev` build target, bind-mounted source with hot reload, development environment variables, startup bootstrap, health check, and dependencies on the supporting containers. It also defines shared YAML anchors for log driver and media storage settings.

## Key elements
- **`x-logging` / `&container-logging`**: sets `driver: ${CONTAINER_LOG_DRIVER:-json-file}`. Every service uses it so Alloy, which tails log files, can see all containers. Podman's default `journald` writes no files, so podman users need `k8s-file`.
- **`x-media-env` / `&media-env`**: fixed development S3 settings (`NODE_MEDIA_DRIVER=s3`, endpoint `http://media:3900`, bucket `media`, throwaway access key and secret). Shared by the app and the other image-handling services. The `media` service creates the bucket and key on first start.
- **`app` service**:
  - `build.target: dev`. The rest of the build definition lives in `compose.yaml`.
  - `restart: 'on-failure:5'`, so a boot refusal ends as `Exited (1)` instead of looping silently.
  - No published port. An `edge` service takes the API's port and forwards to `app`.
  - Environment:
    - `NODE_ENV=development`, plus the media anchor.
    - `NODE_TRUST_PROXY_HOPS=1`.
    - Redis URLs: `NODE_REDIS_URL` points at `cache`, and `NODE_RATE_LIMIT_REDIS_URL` points at `limits`.
    - `NODE_RABBITMQ_URL` points at `queue`.
    - Three shell-overridable rate limits: `NODE_RATE_LIMIT_MAX` (100), `NODE_AUTH_RATE_LIMIT_MAX` (10) and `NODE_AUTH_RATE_LIMIT_ADDRESS_MAX` (30).
    - Observability: `OTEL_EXPORTER_OTLP_ENDPOINT` (empty by default), `NODE_SERVICE_NAME`, and the host-facing `NODE_LOKI_HOST`, `NODE_UMAMI_HOST` and `NODE_FARO_COLLECTOR_URL`.
    - Analytics: `NODE_ANALYTICS_PROVIDER` (default `none`), `NODE_UMAMI_INGEST_HOST` (`http://umami:3000`) and `NODE_UMAMI_WEBSITE_ID`.
  - Volumes: `.:/app:Z` (bind mount) and an anonymous `/app/node_modules`.
  - `command`: runs `docker/ensure-deps.sh`, then `npm run db:bootstrap`, then `npm run dev:docker`.
  - `depends_on`: `database` and `media` (both `service_healthy`), and `cache`, `limits` and `queue` (`service_started`).
  - `healthcheck`: a `node -e` fetch of `/livez` on `${NODE_PORT:-3000}`, every 2m, with a 5s timeout, 3 retries and a 30s start period.

## Relationships
- **`compose.yaml`**: the base file this one overrides. The build definition for the `app` service is set there, and this file only adds `target: dev`. This file also refers to services (`database`, `media`, `cache`, `limits`, `queue`, `edge`, `umami`) that belong to the wider stack.
- **`docker/observability/gatus.dev.config.yaml`**: no interaction is visible in the portion of this file shown.

## Notes
- `NODE_MONGODB_HOST` and `NODE_DB_URI` come from `.env`. They are deliberately not redeclared here, because an entry in this block would shadow `.env`.
- `db:bootstrap` runs the index sync, the media bucket sync and the seeder. The seeder skips a database that already holds data. After a seed that died halfway, the next boot wipes and rebuilds. It refuses to run when `NODE_ENV=production`.
- The health check uses `node -e` rather than `curl`, because the alpine Node image does not ship curl.
- Raising rate limits is meant for live E2E runs, from the shell. Never raise them in a deployed environment.
- Changes to `.env` require a rebuild to take effect.
