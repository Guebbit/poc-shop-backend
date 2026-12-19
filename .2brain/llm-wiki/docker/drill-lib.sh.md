---
source: docker/drill-lib.sh
source_sha256: c871768fe842ba134fa340b4242785ae16bae3e76586b9797adc28eb8d72bba3
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:25:10.693761+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/drill-lib.sh

## Purpose
A sourced-only Bash library shared by the production-compose "drill" scripts (`docker/deploy-drill.sh`, `docker/dependency-drill.sh`, `docker/helpdesk-drill.sh`). It builds a throwaway client with generated secrets, labels every container it starts with `crew: boilerplate`, and locates a service's container. Callers must `cd` to the repo root and set `ENGINE` before sourcing it with `. docker/drill-lib.sh`. Docs: `docs/operate/deploy-and-rollback.md#the-drill`.

## Key elements
- `DRILL_EMPTY_SECRETS`: a newline-separated list of secret names that stay empty in a drill (integration tokens, webhook secrets, restic repo env, alert/backup tokens, and similar). An empty file means "unset", so the app boots without that integration.
- `drill_make_client client port smtp_host smtp_port [profiles] [smtp_require_tls]`: creates `clients/$client/secrets/` (mode 0700) and one file per secret named in `compose.production.yaml`.
  - Names are found by grepping `secrets/<name>` lines.
  - Names in `DRILL_EMPTY_SECRETS` get an empty file. All others get `openssl rand -hex 32`.
  - Files are chmod 0644.
  - It also writes an `.env` file inside `clients/$client/` with the compose profile (default `bundled`), `MEDIA_SECRET_KEY`, `NODE_PORT`, SMTP settings, and fixed fake URLs and legal and support details.
  - `smtp_require_tls` defaults to `true`. Pass `false` only for a plain-SMTP sink such as mailpit.
- `drill_overlay client file [extra_yaml]`: writes a compose overlay to `file`. It reads the service names from `$ENGINE compose ... config --services`. Each service gets `labels: { crew: boilerplate }`, and the optional extra YAML (more services) is appended.
- `drill_container_of project service`: prints the first container id (including stopped ones) for that compose project and service, found by compose labels. It prints nothing if there is none.
- `drill_remove_project project`: force-removes the project's containers (with anonymous volumes), named volumes and networks, then deletes `clients/$project`. Errors are suppressed.
- `drill_assert_labelled project`: returns 1 unless the project has at least one container and every container carries `crew=boilerplate`.

## Relationships
No dependency-graph neighbors. By its header comment it is sourced by the three drill scripts named above. It uses the `ENGINE` variable (a container CLI that supports `compose`) and `openssl`.

## Notes
- Because secret names come from `compose.production.yaml`, a new secret added there is generated automatically. Add it to `DRILL_EMPTY_SECRETS` only if it should stay empty.
- The generated `.env` repeats the `media_secret_key` value because Garage reads its key from the environment only.
- `drill_overlay` runs `config` with `APP_IMAGE=unused` and `COMPOSE_PROJECT_NAME` set to the client name. It inherits the profiles from the client's `.env`, so only services in the active profiles get labels.
- Cleanup and label checks rely on compose project labels (`com.docker.compose.project`), so they work whatever state the containers are in.
