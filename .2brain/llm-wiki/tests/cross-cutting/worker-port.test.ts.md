---
source: tests/cross-cutting/worker-port.test.ts
source_sha256: fd77089ca40ae7feacfb31ef590ab4ce0a04db581fd83cb92efba0af835ae5ac
context_sha256: 26151cfbc8d27208abd6609426a8b952e6472bac912388ecd8d3430ae1283da9
generated_at: 2026-12-14T15:31:59.633531+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/worker-port.test.ts

## Purpose
A cross-cutting test that guards against drift in the worker's port. Every config file that spells out the worker port must use the single value declared as `NODE_WORKER_PORT` in the server config. A drifted port in a compose health check or Kubernetes probe would misreport worker health without any visible error.

## Key elements
- `text(relative)`: reads a repo file as UTF-8, resolved against `REPO_ROOT`.
- `workerPort`: `String(serverConfig().NODE_WORKER_PORT)`, the source-of-truth value the tests compare against.
- Compose test: `compose.production.yaml` and `compose.override.yaml` must each contain `:${NODE_WORKER_PORT:-<workerPort>}/livez`, so the health-check default matches the config.
- Kubernetes worker test: splits `k8s/base/worker.yaml` into YAML documents on `\n---\n`, collects every `containerPort: N` / `port: N` value, and expects the set of ports to equal `{workerPort}`.
- Kubernetes heavy worker test: the same check applied to `k8s/base/worker-heavy.yaml`.

## Relationships
- `src/infrastructure/runtime/config.ts`: provides `serverConfig()`, whose `NODE_WORKER_PORT` is the reference value.
- `tests/support/paths.ts`: provides `REPO_ROOT` (imported via the `@tests/paths` alias), used to locate the compose and k8s files.

## Notes
- The checks are text and regex matches, not YAML parsing. Port lines are matched with `(?:containerPort|port): (\d+)`, so any port in these manifests must be the worker port, or the test fails.
- The compose assertion matches the literal string, including the `${NODE_WORKER_PORT:-…}` default syntax and the `/livez` path.
- The two Kubernetes tests duplicate their extraction logic inline.
