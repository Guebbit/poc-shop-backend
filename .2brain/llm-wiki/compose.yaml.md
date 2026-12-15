---
source: compose.yaml
source_sha256: 2e93f7dfb1f944fd33720b1b60b25d7723f58c897622a5cd81f722d4b42a4eb7
context_sha256: b11b1a97f4f2f4eb118d60010e61049e16a6f3bf05f0f42e65e5c928cd56279a
generated_at: 2026-12-14T09:47:08.269764+00:00
model: claude-code:claude-sonnet-5-5
---

# compose.yaml

## Purpose
The shared base of both Docker/Podman Compose stacks. It declares the service names, how `app` is built, and the image pins that are identical in development and production. It is never run on its own: it is always combined with an overlay file.

## Key elements
- `app`: the API. Built from context `.` with `docker/Dockerfile`. Each overlay picks its own `build.target` stage.
- `database`: MongoDB `9.0.8`, digest-pinned.
- `cache` and `limits`: two Redis instances (the response cache and the rate-limit store) using the same `8.10.3-alpine` digest-pinned image.
- `media`: Garage `v2.5.0`, a single-node S3-compatible media bucket. Overlays set its command, secrets and ports.
- `queue`: RabbitMQ, declared as an empty mapping (`{}`). Its image differs by environment (development adds the management UI), so each overlay sets it.
- `prometheus`, `alertmanager`, `loki`, `alloy`: the monitoring stack, digest-pinned and identical in both stacks.

## Relationships
- `compose.override.yaml` is the development overlay. A plain `docker compose up` auto-loads it beside this file. It sets profiles (monitoring services go under `observability`), ports, environment, hardening, healthchecks, the `queue` image and the `app` build target.
- `compose.production.yaml` is the production overlay. It must be passed explicitly as `-f compose.yaml -f compose.production.yaml`, which turns off the auto-load. It sets the same kinds of keys as the dev overlay, with monitoring services under the `monitoring` profile.
- The CI, image-scan and dependabot files (`github/workflows/ci.yml`, `github/workflows/image-scan.yml`, `github/dependabot.yml`) are listed as graph neighbors. This file does not reference them. They are most likely related through the pinned image references, but that is not shown here.

## Notes
- Rule: a key lives in exactly one of the three files. Every service listed here must exist in both overlays.
- No overlay overrides a value, so `!reset` and `!override` are never used. The header says podman-compose 1.6.0 breaks on both for mappings.
- `${VAR:?}` required-variable checks are avoided here because development reads this file too.
- Images are pinned as `tag@sha256:digest`. Bumping one changes both stacks at once.
- The header points to `docs/operate/ways-to-deploy/docker-server.md#the-production-compose-file` for more detail. It also notes that `docker/deploy.sh` always passes both files in production.
