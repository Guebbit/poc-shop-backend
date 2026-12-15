---
source: compose.production.yaml
source_sha256: 815e827ac7a1a99f7b13b9e3c59fdb50350d100a76c079e4ed774dbe140f0dd3
context_sha256: d6debbe470306d7d6ff89ff7d67162a97b006131c5dac983d7204483874b463c
generated_at: 2026-12-14T09:46:56.751741+00:00
model: claude-code:claude-sonnet-5-5
---

# compose.production.yaml

## Purpose

The production Docker Compose stack for the API. It is layered on top of the shared `compose.yaml` and is always run with both files (`-f compose.yaml -f compose.production.yaml`). Passing `-f` explicitly stops Compose from auto-loading the development `compose.override.yaml`. It runs the image built by the `runtime` stage of `docker/Dockerfile`, mounts no source, exposes no database port to the host, and starts only the services the application cannot run without. One stack serves one client.

## Key elements

- **`x-logging` (`&logging`)**: merged into every service with `logging: *logging`. It uses the `json-file` driver by default, overridable with `CONTAINER_LOG_DRIVER` (for Podman). It rotates at 10 MB × 5 files, so each container is capped at about 50 MB.
- **`x-hardening` (`&hardening`)**: shared by `app`, `worker`, `worker-heavy`, `cron` and `setup`, which all run the same image. It sets `read_only: true`, `cap_drop: [ALL]` and `no-new-privileges`, and mounts a 64 MB `noexec,nosuid` tmpfs at `/tmp` for upload staging.
- **`x-data-hardening` (`&data-hardening`)**: used by `database`, `mongo-rs-init`, `cache` and `queue`. It drops all capabilities and adds back only CHOWN, SETUID, SETGID, DAC_OVERRIDE and FOWNER. It is not `read_only`, because the official images' entrypoints need a writable root.
- **`x-monitoring-hardening`**: drops all capabilities and sets no-new-privileges for the monitoring services.
- **`x-backup-env` (`&backup-env`)**: the `BACKUP_*` environment block for the backup service. It covers the repository, schedule, retention and prune settings.
- **Profiles (all off by default, enabled through `COMPOSE_PROFILES`)**:
  - `monitoring`: Prometheus, Alertmanager and node_exporter. No ports are published, and Prometheus scrapes with the `metrics_token` secret.
  - `logs`: Loki and Alloy. Requires `monitoring`.
  - `faro`: `alloy-faro`, the browser-telemetry receiver, bound to `127.0.0.1:${ALLOY_FARO_PORT}`. Requires `logs`.
  - `backup`: a `backup` service in its own container. It stays dormant while `BACKUP_REPOSITORY` is empty.
  - `restore-drill`: restores the latest snapshot into a throwaway Mongo and compares counts.
- **`setup` service**: runs `deploy:setup` (indexes, access bootstrap, media bucket). It never runs the demo seeder, because `scenarios/apply.ts` refuses `NODE_ENV=production`.
- **`APP_IMAGE`**: names the image that `app`, `cron` and `setup` run. It has no default, so there is no mutable `latest` tag. `docker/deploy.sh` sets it.

## Relationships

- **`compose.yaml`**: the shared base. It holds the service names, how `app` is built and the image pins both stacks share. This file is always layered on top of it.
- **`compose.backup-server.yaml`**: a related compose file in the graph. This file's `backup` profile and `restore-drill` cover the client-side backup side.
- **`docker/observability/alertmanager.config.template.yaml`**: Alertmanager renders its routing from this template using the `ALERT_*` variables in the client's `.env`. With none set, every alert goes to the `null` receiver.
- **`INSTALL.md`**: documents installing and deploying the stack.
- **`github/workflows/dependency-drill.yml`, `image-scan.yml`, `zammad-advisories.yml`**: CI workflows linked to this file in the graph. The portion of the file shown does not say how they use it.

## Notes

- `docker/deploy.sh` is the supported entry point. It always names both compose files, sets `APP_IMAGE`, checks health and rolls back on failure.
- Client config lives in `clients/<name>/.env` and `clients/<name>/secrets/`, never in the image. `COMPOSE_PROFILES` and `COMPOSE_PROJECT_NAME` namespace and select that client's stack.
- Secrets are files, and each service gets only its own.
- The OTLP telemetry collector is deliberately not defined here. The note at the bottom of the file covers it.
- `down -v` also deletes the data volumes.
- Podman needs `CONTAINER_LOG_DRIVER=k8s-file` and its own `CONTAINER_LOGS_PATH`.
- `ALLOY_FARO_ALLOWED_ORIGINS` is deliberately left without `:?`. Empty means no origin is allowed.
- The `storage` and `quarantine` named volumes are not `noexec`.
