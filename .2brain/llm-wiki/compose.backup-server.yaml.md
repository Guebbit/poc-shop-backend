---
source: compose.backup-server.yaml
source_sha256: 94863b516112d5be2faf6b2f2dd30a843d5cab4ebb10b21deef8c3a8f48fce45
context_sha256: 30a560304776f015ca484ffa9e186a9ef3bf9a5e84f8b335a5029d7610987b92
generated_at: 2026-12-14T09:46:20.602009+00:00
model: claude-code:claude-sonnet-5-5
---

# compose.backup-server.yaml

## Purpose
Compose stack for the second machine that receives every client's restic backups. It runs an append-only restic REST endpoint (so a compromised client cannot delete history) and a weekly maintenance job that does the only deletes (`forget --prune`) and integrity checks (`restic check`) on the same disk. It is dormant until started manually on a separate host, with its own `.env`: `docker compose -f compose.backup-server.yaml up -d`.

## Key elements
- **`init`**: one-shot root container (only the `CHOWN` capability) that creates `/data/repos` on the `backup-data` volume and chowns it to uid/gid 1000. It uses a subfolder because an image with its own `/data` (rclone's) resets ownership of the volume root on first mount.
- **`rest`**: `rclone serve restic /data/repos` pinned to `rclone/rclone:1.76.0` by digest.
  - Flags: `--append-only`, `--private-repos` (each htpasswd user reaches only the folder with its own name), TLS via `--cert`/`--key`, `--min-tls-version=tls1.2`.
  - Publishes `${BACKUP_SERVER_BIND:-0.0.0.0}:${BACKUP_SERVER_PORT:-8000}:8000`.
- **`maintenance`**: runs `${BACKUP_IMAGE:-boilerplate-backup:latest}` with `BACKUP_SERVER_MODE=true`.
  - Schedule: `BACKUP_SERVER_SCHEDULE`, default `0 4 * * 0`.
  - Retention: `BACKUP_KEEP_HOURLY/DAILY/WEEKLY/MONTHLY`, defaults 24/7/4/6.
  - Other settings: `BACKUP_HELPDESK_MAX_DAYS` (default 220), `BACKUP_CHECK_SUBSET` (default 5%), and the optional `BACKUP_HEARTBEAT_URL` / token file for this machine's own Gatus endpoint.
  - Healthcheck: curl against Supercronic's `/health` on port 9746, declared in the compose file.
- **`x-logging` / `x-hardening` anchors**: shared log options and a hardening profile (read-only root, `cap_drop: ALL`, `no-new-privileges`, user 1000:1000). `init` sets its own security options instead of using `x-hardening`.
- **Secrets** (files under `./backup-server/`): `htpasswd`, `tls.crt`, `tls.key`, `heartbeat_token`.
- **Volumes**: `backup-data` (all repositories) and `backup-cache`.

## Relationships
- **`compose.production.yaml`**: no code-level link is visible. The header says client stacks reach this server only when `BACKUP_REPOSITORY=rest:https://<host>:8000/<client>/` is set. The `init` and `maintenance` services use the same `BACKUP_IMAGE` variable (default `boilerplate-backup:latest`) as the backup tooling.
- **`github/workflows/image-scan.yml`**: no interaction is visible in this file. The `rest` image is digest-pinned, which suits image scanning.
- `maintenance` reads each client's restic password from `./backup-server/clients/<name>/password`, mounted read-only.

## Notes
- `./backup-server/` is gitignored and never baked into an image.
- `BACKUP_HELPDESK_MAX_DAYS` should match the clients' `NODE_ERASURE_LEDGER_RETENTION_DAYS`.
- An empty `heartbeat_token` file means no bearer header is sent. An empty `BACKUP_HEARTBEAT_URL` turns the heartbeat off.
- The `maintenance` healthcheck is declared in compose because Podman builds OCI images, which drop the image's own `HEALTHCHECK`.
- No Docker socket is mounted, and no host path is used beyond `./backup-server/`.
- The `tmpfs` mounts for `/tmp` are `noexec,nosuid`.
