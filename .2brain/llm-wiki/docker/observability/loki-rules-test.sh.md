---
source: docker/observability/loki-rules-test.sh
generated_at: 2026-12-14T09:52:57.980785+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki-rules-test.sh

## Purpose
A smoke test that proves the Loki alert rules load and parse. `promtool` can't read LogQL, and `loki -verify-config` doesn't read rule files, so the script runs Loki itself. It starts a throwaway container from the image pinned in `compose.yaml`, with the production config and the rules mounted where compose mounts them. It then checks that the ruler lists the rule group and reports it healthy. It does not make any rule fire or assert thresholds.

## Key elements
- **Image discovery**: `sed` pulls the first `grafana/loki:<tag>` image line from `compose.yaml`. The script exits with an error if none is found.
- **Container lifecycle**: `docker run -d` with a name that includes the PID, the label `crew=boilerplate`, and a `trap ... EXIT` that force-removes the container on any exit. It doesn't use `--rm`, so a container that dies at startup can still be read with `docker logs`.
- **Mounts and flags**:
  - The Loki config file is mounted read-only inside the container as `loki-config.yaml` under `/etc/loki`.
  - The rules file is mounted read-only inside the container under `/var/loki/rules/fake/`, as `app.yaml`.
  - `-ruler.evaluation-interval=2s` makes the first evaluation happen quickly.
  - `--tmpfs /var/loki:mode=0777` provides a writable data directory.
  - Port 3100 is published on a free loopback port (`-p 127.0.0.1::3100`), which is read back with `docker port`.
- **Readiness wait**: polls `/ready` for up to 60 s. On timeout it prints the last 20 container log lines and exits 1.
- **Rule check**: polls `/prometheus/api/v1/rules` for up to 30 s, waiting for a response containing the group `"name":"BackendErrorLogs"` followed by `"health":"ok"`. On failure it prints the API response and filtered container logs, then exits 1.
- **Success output**: `loki-rules-test: the rules load, parse and evaluate`.

## Relationships
No graph neighbors are listed, and the script is not imported by or linked to other files in the dependency graph. By file reference it reads `compose.yaml` for the Loki image tag and mounts two sibling files from `docker/observability/`: `loki.config.yaml` (the Loki config) and `loki.app.rules.yaml` (the rules file).

## Notes
- Run with `bash docker/observability/loki-rules-test.sh`. The script `cd`s to the repo root itself.
- It requires a container engine (`docker` or the podman shim) and `curl`.
- The group name `BackendErrorLogs` is hard-coded, so renaming it in the rules file breaks this test.
- The health check is a substring match on the raw JSON, not a parse, and assumes compact output with no spaces after the colons.
- The rules are mounted under the `fake` directory, the tenant name Loki uses when auth is disabled.
- Loki takes about 15 s to become ready.
