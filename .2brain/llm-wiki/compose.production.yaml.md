---
source: compose.production.yaml
source_sha256: 24f591c69d522687eb4011d9f29ce708fc999761ba1eb9d82992d74549ef8af6
context_sha256: 920aee104c7b231c1f1bfe7c8ae8bb75aef579debd1ab3f103b09574aaf5784c
generated_at: 2026-12-19T10:22:34.582597+00:00
model: claude-code:claude-sonnet-5-5
---

# compose.production.yaml

## Purpose

The production Docker Compose stack for the API. It is layered on top of the shared `compose.yaml` and is always run with both files (`-f compose.yaml -f compose.production.yaml`). Naming both files explicitly stops Compose from auto-loading the development `compose.override.yaml`. It runs a pinned image built by the `runtime` stage of `docker/Dockerfile`, mounts no source, publishes no database port to the host, and starts only the services the application cannot run without. Each stack serves one client, selected by `COMPOSE_PROJECT_NAME`, with config and secrets in `clients/<name>/`.

## Key elements

The visible part of the file defines YAML anchors and the header documentation for optional profiles:

- **`x-logging`** (`&logging`): merged into every service with `logging: *logging`. The driver is `${CONTAINER_LOG_DRIVER:-json-file}`, with `max-size: 10m` and `max-file: '5'`, which caps each container at about 50 MB. The driver is a variable because Podman defaults to `journald`.
- **`x-hardening`** (`&hardening`): shared by `app`, `worker`, `worker-heavy`, `cron` and `setup`, which all run the same image. It sets `read_only: true`, `cap_drop: [ALL]` and `no-new-privileges`. It also mounts a 64 MB `/tmp` tmpfs with `noexec,nosuid` for upload staging.
- **`x-data-hardening`** (`&data-hardening`): for `database`, `mongo-rs-init`, `cache` and `queue`. It drops all capabilities and adds back only CHOWN, SETUID, SETGID, DAC_OVERRIDE and FOWNER. It does not set `read_only`, because the official entrypoints need a writable root.
- **`x-monitoring-hardening`** (`&monitoring-hardening`): drops all capabilities and sets no-new-privileges.
- **`x-backup-env`** (`&backup-env`): the `BACKUP_*` environment defaults. These include the repository, schedule, `BACKUP_HOST` taken from `COMPOSE_PROJECT_NAME`, and the hourly, daily and weekly retention counts. The visible content cuts off partway through the monthly retention setting.
- **Profiles described in the header comments**, all off by default:
  - `monitoring`: Prometheus, Alertmanager and node_exporter.
  - `logs`: Loki and Alloy.
  - `faro`: `alloy-faro`, the browser-telemetry receiver.
  - `backup`: the `backup` service, plus a `restore-drill` profile.
- **`setup` service** (described in the header): runs `deploy:setup`, which covers indexes, the access bootstrap and the media bucket. It never runs the demo seeder.
- **`APP_IMAGE`**: names the image that `app`, `cron` and `setup` run. It has no default.

## Relationships

- **`compose.yaml`**: the shared base file. It holds service names, how `app` is built and the common image pins. This file is layered over it.
- **`compose.backup-server.yaml`**: a neighboring Compose file. The visible content does not describe how it interacts with this one.
- **`docker/observability/loki.app.rules.yaml`**: the rules file Loki's ruler loads under the `logs` profile. It warns when the backend logs more than a handful of error lines in 15 minutes.
- **`k8s/base/app.yaml`, `cache.yaml`, `cron.yaml`, `media.yaml`, `setup.yaml`**: Kubernetes manifests whose names match this stack's services (app, cache, cron, media, setup). The visible content does not describe the link between them and this file.
- **`github/workflows/dependency-drill.yml`, `image-scan.yml`, `zammad-advisories.yml`**: CI workflows linked to this file in the dependency graph. The visible content does not show how.

## Notes

- Never run a bare `docker compose up` on a server, because it would load the development override. The header says `docker/deploy.sh` always names both files, sets `APP_IMAGE`, checks health, rolls back on failure and supports `--rollback`.
- `APP_IMAGE` has no default. Using a mutable `latest` tag left nothing to roll back to.
- Production never seeds demo data. `scenarios/apply.ts` refuses `NODE_ENV=production`, so the database starts empty.
- The OTLP telemetry collector is deliberately not defined in this file. A note at the bottom of the file explains this, but it is beyond the visible content.
- The `logs` profile requires `monitoring`, and `faro` requires `logs`.
- The monitoring services publish no host ports, because Prometheus and Alertmanager have UIs with no login.
- Prometheus scrapes with the same `metrics_token` secret that the app uses for `NODE_METRICS_TOKEN`.
- The `faro` receiver binds to loopback (`127.0.0.1:${ALLOY_FARO_PORT}`), and a proxy snippet fronts it.
- Named volumes (`storage`, `quarantine`) are not `noexec`. Only `/tmp` is.
