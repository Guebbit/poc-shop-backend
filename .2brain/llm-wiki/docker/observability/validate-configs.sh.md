---
source: docker/observability/validate-configs.sh
generated_at: 2026-12-14T09:56:00.306594+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/validate-configs.sh

## Purpose
A Bash script that validates the production observability configs (Loki, Alloy) and, when the `faro` profile exists, the Faro Alloy config and its nginx proxy snippet. Each config is checked with the container image the repository pins, so an image version bump and a config the new version rejects cannot land separately. Dev-only configs are skipped, because a bad one fails immediately on `compose up`.

Run it with `bash docker/observability/validate-configs.sh`. It needs a container engine (`docker` or the podman shim).

## Key elements
- `image_in file repository`: uses `sed` to extract the first `image:` value in a compose file that matches `<repository>:<tag>`. It tolerates an optional `docker.io/` prefix.
- `check label image [docker run args...]`: fails with exit 1 if the image is empty. Otherwise it prints `== label (image)` and runs `docker run --rm` with `docker/observability` mounted read-only at `/obs`. Output is discarded, so only failures show.
- Loki check: runs `loki -verify-config` on the Loki config file in the mounted folder (`/obs/loki.config.yaml` inside the container), using the `grafana/loki` image from `compose.yaml`.
- Alloy production check: mounts `alloy.logs.config.alloy` as `/conf/logs.alloy` and runs `alloy validate /conf`, using the `grafana/alloy` image from `compose.yaml`.
- Faro checks, run only if `docker/observability/alloy.faro.production.alloy` exists:
  - Alloy Faro config: validated with `ALLOY_FARO_ALLOWED_ORIGINS=https://example.com` set, because the config reads `sys.env` and `alloy validate` evaluates it.
  - nginx snippet: mounts `docker/proxy` and runs `nginx -t` on a minimal generated `nginx.conf` that includes `/proxy/faro.nginx.conf`.

## Relationships
No graph neighbors are listed, and the script has no dependency-graph links to other files. It is a standalone script that is run by hand and reads other files only as inputs to the checks it performs.

## Notes
- The script runs `set -euo pipefail` and `cd`s to the repository root (two levels above the script) first, so it works from any directory.
- A missing image match fails with `validate-configs: no image found for <label>`. This also happens if the nginx `FROM ... AS docs` line in `docker/Dockerfile` stops matching the regex.
- Only the first matching `image:` line is used, so Loki and Alloy are each assumed to be pinned once in `compose.yaml`.
- On success it prints `validate-configs: all configs accepted`.
