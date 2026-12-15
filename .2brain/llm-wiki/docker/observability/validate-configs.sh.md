---
source: docker/observability/validate-configs.sh
generated_at: 2026-12-15T05:51:54.913071+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/validate-configs.sh

## Purpose
A Bash script that validates the observability configs production runs (Loki, Alloy) and, if the `faro` profile exists, its Alloy config and nginx proxy snippet. Each config is checked with the image the repository pins, so an image version bump and a config the new version rejects can't land separately. Dev-only configs are skipped, since a bad one fails immediately on `compose up`. Run it with `bash docker/observability/validate-configs.sh`.

## Key elements
- **`image_in <file> <repository>`**: uses `sed` to pull the first `image:` reference matching the repository prefix from a compose file. It ignores an optional `docker.io/` prefix.
- **`check <label> <image> <docker run tail...>`**: exits with an error if the image is empty. Otherwise it prints `== label (image)` and runs `docker run --rm` with the `docker/observability` folder mounted read-only at `/obs`. Output is discarded.
- **Loki check**: takes the `grafana/loki` image from `compose.yaml` and runs `-config.file=/obs/loki.config.yaml -verify-config`. Here `/obs/loki.config.yaml` is the path inside the container, where the mounted `docker/observability` folder appears as `/obs`.
- **Alloy production check**: takes the `grafana/alloy` image from `compose.yaml`. It mounts `alloy.logs.config.alloy` as `/conf/logs.alloy` and runs `alloy validate /conf`.
- **Faro block** (only if `docker/observability/alloy.faro.production.alloy` exists):
  - Validates the Faro Alloy config with `ALLOY_FARO_ALLOWED_ORIGINS=https://example.com` set.
  - Validates the proxy snippet `faro.nginx.conf` (from the `docker/proxy` folder) with `nginx -t`, using a minimal generated `nginx.conf` that includes it.
- Ends by printing `validate-configs: all configs accepted`.

## Relationships
No graph neighbors, so it has no tracked dependencies on other files in the graph. It is a standalone script that reads config and pin files by path at run time.

## Notes
- It runs `cd` to the repository root (two levels above the script), so it works from any directory.
- It needs a container engine: `docker` or the podman shim.
- The Loki and Alloy images come from `compose.yaml`. The nginx image comes from the `FROM docker.io/library/nginx:... AS docs` line in `docker/Dockerfile`. If that line doesn't match, the image is empty and `check` fails.
- `set -euo pipefail` is on, and a missing image for any check aborts the run with a message on stderr.
- The Faro Alloy config needs a dummy origin value because `alloy validate` evaluates `sys.env` the way a real run does.
