---
source: docker/observability/validate-configs.sh
<<<<<<< HEAD
generated_at: 2026-12-15T05:51:54.913071+00:00
=======
generated_at: 2026-12-19T05:59:02.346009+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/observability/validate-configs.sh

## Purpose
<<<<<<< HEAD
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
=======
A Bash script that checks the observability configs production runs (Loki, Alloy) against the container images the repository pins. If the optional `faro` profile exists, it also checks the Faro Alloy config and its nginx proxy snippet. Bumping an image and shipping a config the new version rejects can't land separately. Dev-only configs aren't checked, because a bad one fails right away on `compose up`.

Run it with `bash docker/observability/validate-configs.sh`. It needs a container engine (`docker`, or the podman shim).

## Key elements
- **`image_in file repository`**: reads a compose file with `sed` and returns the first `image:` value matching `<repository>:<tag>`. An optional `docker.io/` prefix is accepted.
- **`check label image args...`**: exits with an error if the image is empty. Otherwise it prints `== label (image)` and runs `docker run --rm` with the `docker/observability` folder mounted read-only at `/obs` in the container. The rest of the arguments are the `docker run` tail, and stdout is discarded.
- **Loki check**: takes the `grafana/loki` image from `compose.yaml` and runs it with `-config.file=/obs/loki.config.yaml -verify-config`, where `/obs/loki.config.yaml` is the Loki config inside the mounted folder.
- **Alloy production check**: takes the `grafana/alloy` image from `compose.yaml`. It mounts the logs Alloy config as `/conf/logs.alloy` and runs `alloy validate /conf`.
- **Faro block**: runs only if `docker/observability/alloy.faro.production.alloy` exists.
  - It validates that file with the same Alloy image, passing `ALLOY_FARO_ALLOWED_ORIGINS=https://example.com` because `alloy validate` evaluates `sys.env`.
  - It then runs `nginx -t` on the Faro nginx snippet in `docker/proxy`. The snippet is included from a minimal generated `nginx.conf`.
  - The nginx image is read from the `FROM ... AS docs` line in `docker/Dockerfile`.
- Ends by printing `validate-configs: all configs accepted`.

## Relationships
The file has no graph neighbors, and no other file in the dependency graph interacts with it. It reads `compose.yaml` and `docker/Dockerfile` for image pins, and it mounts config files from `docker/observability` and `docker/proxy`, all as plain file paths rather than code dependencies.

## Notes
- The script runs `set -euo pipefail` and `cd`s to the repository root, so it works from any directory.
- Image versions are never hardcoded. They come from `compose.yaml` and the `docs` stage of `docker/Dockerfile`.
- The nginx image is found by the exact pattern `FROM docker.io/library/nginx:<tag> AS docs`. If that line changes shape, the image comes back empty and `check` fails with "no image found".
- The `check` helper does not mount the faro Alloy file as part of `/obs`. Each Alloy check mounts its own config file under `/conf`.
>>>>>>> core
