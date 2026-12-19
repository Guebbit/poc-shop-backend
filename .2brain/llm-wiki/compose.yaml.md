---
source: compose.yaml
source_sha256: 2e93f7dfb1f944fd33720b1b60b25d7723f58c897622a5cd81f722d4b42a4eb7
context_sha256: a4ed1d61b7559bb8e7cd2e8a416d801cf536e09c1a51e1fea9f342ff5acc712c
generated_at: 2026-12-19T10:22:46.697643+00:00
model: claude-code:claude-sonnet-5-5
---

# compose.yaml

## Purpose
The shared base of both Docker Compose stacks (development and production). It declares the service names, how `app` is built, and the image pins that are identical in both stacks. It is never run alone: each stack layers an overlay file on top of it.

## Key elements
- **`app`**: the API. It is built from context `.` with `docker/Dockerfile`. Each overlay chooses its own `build.target` stage.
- **`database`**: MongoDB `mongo:9.0.8`, digest-pinned.
- **`cache`** and **`limits`**: two Redis instances (response cache and rate-limit store) that share one digest-pinned `redis:8.10.3-alpine` image.
- **`media`**: Garage `v2.5.0`, a single-node S3-compatible media bucket. Each overlay sets its command, secrets and ports.
- **`queue`**: RabbitMQ, declared as an empty `{}` placeholder. The image differs by design (development adds the management UI), so each overlay sets it.
- **Monitoring services**, all digest-pinned:
  - `prometheus` v3.13.5
  - `alertmanager` v0.35.0
  - `loki` 3.7.10
  - `alloy` v1.22.0

## Relationships
- **`compose.override.yaml`**: the development overlay. A plain `docker compose up` auto-loads it beside this file. It sets profiles, ports, environment, hardening, healthchecks and the `app` build target for development.
- **`compose.production.yaml`**: the production overlay. It is always used as `-f compose.yaml -f compose.production.yaml`. It supplies the production settings and the `app` build target.
- The other graph neighbors (`README.md`, `docker/observability/loki.config.yaml`, the GitHub `dependabot.yml`, `ci.yml` and `image-scan.yml`) are not referenced in this file's content. They are presumably related through the pinned images and the stack setup, but no direct interaction is visible here.

## Notes
- **One file per key:** a key lives in exactly one of the three files. Every service listed here must also exist in both overlays.
- **No overrides:** no overlay overrides a value. That is why the stack avoids `!reset` and `!override`, which break on mappings in podman-compose 1.6.0.
- **No `${VAR:?}`:** required-variable interpolation is avoided here because development reads this file too.
- **Explicit `-f` turns off auto-load:** this is why production always names both files.
- **Profiles:** the monitoring services are under the `observability` profile in development and `monitoring` in production. Each overlay sets its own profile, and both run the same images.
- **Image bumps:** version bumps must update the tag and the `@sha256` digest together. The `cache` and `limits` pins are duplicated and must stay identical.
