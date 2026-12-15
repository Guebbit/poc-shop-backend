---
source: docker/observability/loki-rules-test.sh
generated_at: 2026-12-15T05:51:19.345999+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/loki-rules-test.sh

## Purpose
A smoke test that proves the Loki alerting rules load, parse and evaluate. `promtool` cannot read LogQL, and `loki -verify-config` does not read rule files, so the script runs Loki itself. It starts a throwaway container from the image pinned in `compose.yaml`, with the production config and the rules file mounted where compose mounts them. Run it with `bash docker/observability/loki-rules-test.sh`. It needs a container engine (`docker` or the podman shim) and `curl`.

## Key elements
- **Image discovery**: it `cd`s to the repo root. It extracts the `grafana/loki:<tag>` image from `compose.yaml` with `sed`, and exits with an error if none is found.
- **Container setup**: it runs a detached container named `boilerplate-loki-rules-$$` with the label `crew=boilerplate`.
  - Port 3100 is published on a free loopback port (`-p 127.0.0.1::3100`), which is read back with `docker port`.
  - `/var/loki` is a world-writable `--tmpfs`, standing in for the data volume compose uses.
  - It mounts the host's Loki config read-only as the container's Loki config, and mounts the host's app rules file read-only under the rules directory for the `fake` tenant.
  - It passes `-ruler.evaluation-interval=2s` so the ruler evaluates right away.
- **Cleanup trap**: an `EXIT` trap force-removes the container, including after a failure. There is no `--rm`, so a container that dies at start can still be inspected.
- **Readiness wait**: it polls `/ready` for up to 60 s. On timeout it prints the last 20 log lines and exits 1.
- **Rule check**: it polls `/prometheus/api/v1/rules` for up to 30 s. It passes when the response contains the group `BackendErrorLogs` followed by `"health":"ok"`. Otherwise it prints the response and the filtered logs, then exits 1.

## Relationships
It has no graph neighbors and no tracked dependencies. It reads or mounts a few files by path (`compose.yaml` plus the Loki config and app rules files in `docker/observability/`), but these are not graph dependencies.

## Notes
- It only checks that rules load, parse and evaluate. It does not make a rule fire or assert thresholds; the threshold is read in the rules file.
- The check is hard-coded to the group name `BackendErrorLogs`. Renaming that group in the rules file breaks the test.
- The match is a plain substring match on the JSON response, with no JSON parsing. `health` stays `unknown` until the first evaluation, and `err` appears if a query fails.
- Loki takes about 15 s to become ready, as its ring needs time to settle.
