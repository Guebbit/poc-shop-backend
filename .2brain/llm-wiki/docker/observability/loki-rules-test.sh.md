---
source: docker/observability/loki-rules-test.sh
generated_at: 2026-12-19T10:27:24.073538+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki-rules-test.sh

## Purpose
A smoke test that proves the Loki alert rules file loads, parses and evaluates. `promtool` can't read LogQL and `loki -verify-config` doesn't read rule files, so the script starts a throwaway Loki container and asks its ruler API about the rules. It does not make a rule fire. Rule thresholds are meant to be checked by reading the rule file.

Run it with `bash docker/observability/loki-rules-test.sh`. It needs a container engine (`docker` or the podman shim) and `curl`.

## Key elements
- **Image discovery**: it extracts the `grafana/loki:<tag>` image from `compose.yaml` with `sed`, so the test uses the version that compose pins. It exits with an error if none is found.
- **Container setup**: it runs a detached container named `boilerplate-loki-rules-$$` with the label `crew=boilerplate`.
  - It publishes port 3100 on a free loopback port and reads the port back with `docker port`.
  - It mounts the production `docker/observability/loki.config.yaml` into the container, read-only.
  - It mounts `docker/observability/loki.app.rules.yaml` into the container's Loki rules folder, under the `fake` tenant directory, read-only.
  - It mounts a `--tmpfs` at `/var/loki` with mode 0777.
  - It passes `-ruler.evaluation-interval=2s`.
- **Readiness wait**: it polls `/ready` for up to 60 s. On timeout it prints the last 20 container log lines and exits 1.
- **Rule check**: it polls `/prometheus/api/v1/rules` for up to 30 s, until the response contains the group `BackendErrorLogs` and `"health":"ok"`. On failure it prints the response and filtered container logs, then exits 1.
- **Cleanup**: an `EXIT` trap runs `docker rm -f` on the container.

## Relationships
The script has no graph neighbors and no code dependencies on other scripts. It reads three files by path, which are not graph neighbors: `compose.yaml` for the image tag, and the Loki config and rules files under `docker/observability/`.

It changes into the repo root with `cd "$(dirname "$0")/../.."` before doing anything else.

## Notes
- The container is started without `--rm`, so one that dies at start can still be inspected with `docker logs`. The trap removes it on every exit.
- The tmpfs replaces the data volume that compose uses. Loki writes there as its own user, so a plain bind mount would be owned by root.
- The 2 s evaluation interval replaces the default of one minute, so the rule is evaluated at once.
- Loki takes about 15 s to become ready, because its ring has to settle first.
- The `health` value is `unknown` until the first evaluation. A failing query gives `err` plus a message.
- The success check is a glob match on the raw JSON: `"name":"BackendErrorLogs"` followed later by `"health":"ok"`. It does not parse the JSON, and it does not tie the health value to that group. The group name is hardcoded.
