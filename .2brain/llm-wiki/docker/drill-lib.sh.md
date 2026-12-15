---
source: docker/drill-lib.sh
source_sha256: 2c1b9533a83419772491973cd3bf891e712d81ba2b0b45c7f757aa53249a9df8
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:50:33.636446+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/drill-lib.sh

## Purpose

A sourced-only shell library shared by the production-compose "drill" scripts. It builds a throwaway client directory with generated secrets and an `.env`, writes a compose overlay that labels every container `crew: boilerplate`, and offers helpers to locate, verify, and clean up a project's containers. It is sourced (`. docker/drill-lib.sh`) by `docker/deploy-drill.sh`, `docker/dependency-drill.sh` and `docker/helpdesk-drill.sh`, after they `cd` to the repo root and set `ENGINE`. Docs: `docs/operate/deploy-and-rollback.md#the-drill`.

## Key elements

- `DRILL_EMPTY_SECRETS` — newline-separated list of secret names that stay empty (integration "unset": restic, payment webhook, OAuth, antibot, PostHog, alert/ntfy/Telegram/Pushover, backup heartbeat, Zammad token). Any other secret gets a random value.
- `drill_make_client client port smtp_host smtp_port [profiles=bundled] [smtp_require_tls=true]` — creates `clients/<client>/secrets/` (mode 0700). It writes one file per `secrets/<name>` entry found in `compose.production.yaml`: empty if listed in `DRILL_EMPTY_SECRETS`, otherwise `openssl rand -hex 32`. Files are chmod 0644. It then writes `clients/<client>/.env` with `COMPOSE_PROFILES`, `MEDIA_SECRET_KEY`, `NODE_PORT`, SMTP settings and fixed example URLs and legal/shop values.
- `drill_overlay client file [extra]` — writes a compose overlay to `file`. For each service from `compose config --services` (with the client's `.env`, `compose.yaml` and `compose.production.yaml`), it adds `labels: { crew: boilerplate }`. It appends `extra` (extra services YAML) if given.
- `drill_container_of project service` — prints the first container id for that compose project and service (empty if none).
- `drill_remove_project project` — force-removes the project's containers (and anonymous volumes), named volumes and networks, then deletes `clients/<project>`. Errors are suppressed.
- `drill_assert_labelled project` — returns 1 unless the project has at least one container and all of them carry `crew=boilerplate`.

## Relationships

No graph neighbors. Its callers are the three drill scripts named above.

## Notes

- Not executable on its own: relies on the caller having set `ENGINE` and being in the repo root, since paths like `clients/...` and `compose.production.yaml` are relative.
- New secrets added to `compose.production.yaml` get random values automatically. Only secrets meant to stay empty need an entry in `DRILL_EMPTY_SECRETS`.
- `MEDIA_SECRET_KEY` in `.env` duplicates the `media_secret_key` secret file because Garage reads its key only from the environment. The script assumes that secret exists in compose.
- `drill_overlay` runs `compose config` with `APP_IMAGE=unused` and `COMPOSE_PROJECT_NAME` set to the client.
- `NODE_SMTP_REQUIRE_TLS` should be `false` only for plain-SMTP sinks such as mailpit.
