---
source: docker/observability/validate-configs.sh
generated_at: 2026-12-19T10:29:57.027557+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/validate-configs.sh

## Purpose
A Bash script that validates the observability configs production runs (Loki, Alloy) using the same container images the repository pins. If the `faro` profile exists, it also validates the Faro Alloy config and the nginx proxy snippet for it. The point is that an image version bump and a config the new version rejects can't land separately. Dev-only configs are skipped, since a bad one fails immediately on `compose up`. Run it with `bash docker/observability/validate-configs.sh`. It needs a container engine (`docker`, or the podman shim).

## Key elements
- **`image_in file repository`**: uses `sed` to extract the first `image:` value from a compose file whose repository matches. A leading `docker.io/` is optional. It returns `repository:tag`.
- **`check label image docker-run-args...`**: fails with an error if the image is empty. Otherwise it prints `== label (image)` and runs `docker run --rm` with the `docker/observability` folder mounted read-only at `/obs`. Output is discarded and only the exit status matters.
- **Loki check**: takes `grafana/loki` from `compose.yaml` and runs it with `-config.file=/obs/loki.config.yaml -verify-config`. `/obs/loki.config.yaml` is the in-container path of `loki.config.yaml` in the observability folder.
- **Alloy production check**: takes `grafana/alloy` from `compose.yaml`, mounts `alloy.logs.config.alloy` as `/conf/logs.alloy`, and runs `alloy validate /conf`.
- **Faro checks**: run only if `docker/observability/alloy.faro.production.alloy` exists.
  - Alloy Faro config: validated with `ALLOY_FARO_ALLOWED_ORIGINS=https://example.com` set.
  - nginx snippet: `faro.nginx.conf` from `docker/proxy` is included from a minimal generated `nginx.conf` and checked with `nginx -t`.

## Relationships
The graph lists no neighbors for this file, so there are no tracked dependencies. It only reads other files by path at run time, and no other file in the graph imports or calls it.

## Notes
- The script does `cd` to the repo root (two levels above its own directory), so it can be run from anywhere.
- It runs with `set -euo pipefail`. The first failing check aborts it, and on success it prints `validate-configs: all configs accepted`.
- The nginx image is read from the `FROM docker.io/library/nginx:... AS docs` line in `docker/Dockerfile`, which must match that exact form. Loki and Alloy images come from `compose.yaml`, in lines matching `^ +image: ...`.
- If an image can't be found, the script exits with "no image found for <label>" instead of running with an empty image.
- Alloy `validate` evaluates `sys.env` as a real run does, which is why the Faro check passes a dummy origin.
