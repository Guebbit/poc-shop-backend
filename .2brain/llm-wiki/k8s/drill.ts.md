---
source: k8s/drill.ts
source_sha256: d526da95c1b9b72a09bf30aaeec5809e0298ec43ab2ff4e109f9c491120d8b71
context_sha256: 7973594d14e71829d418a4572ad38d4d45f630ee803c6685cbb9a66490c63c7f
generated_at: 2026-12-19T10:33:20.385032+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/drill.ts

## Purpose
Command-line "drill" script (run via `k8s/rig.sh drill` against the kind cluster that `rig.sh up` created). It does a rolling restart of `app` under steady traffic. It then checks the drain `retry:` on observability's event stream and a frame crossing pods on notifications' stream. It also checks NetworkPolicy isolation. It prints a verdict per check (`PASS`/`FAIL`/`SKIP`) and exits 1 when a check fails.

## Key elements
- **Config constants**: `KUBECONFIG`, `CONTEXT`, `NAMESPACE`, `EDGE` come from `RIG_*` env vars. `GRACE_MS` (30 s, mirrors `terminationGracePeriodSeconds` in `k8s/base/app.yaml`), `LOADERS`, `LOADER_PAUSE_MS`, `MIN_DRAIN_GAP_MS` (1 s) and `ENDPOINT_SAMPLE_MS` tune the restart phase. `IDLE_GAP_REQUESTS` and `IDLE_GAP_MS` (5.2 s) are for an idle-gap phase that sends requests on one connection, spaced just above the app's 5 s keep-alive.
- **`say`**: writes a line to stdout.
- **`Check`**: verdict shape (`name`, `ok`, optional `skipped`, `detail`). Skipped checks print as `SKIP`, never as a pass.
- **`PodRecord`**: per-pod observations: exit code, exit time, the time the pod left the ready endpoints, and its log.
- **`kubectl(args)`**: runs kubectl via `execFile`, always with `--kubeconfig`, `--context` and `-n`, so the drill cannot reach another cluster. It resolves with stdout.
- **`kubectlStream(args, onLine)`**: spawns a long-running kubectl and delivers complete stdout lines. It returns the child.
- **`readyPods()`**: ready `app` pod names, oldest first.
- **`readyEndpoints()`**: the set of pods that are ready in the `app` Service's EndpointSlices.
- **`portForward(pod, remotePort)`**: forwards a random local port to one specific pod. It resolves once kubectl prints its "Forwarding from" line, and rejects if the process ends first.
- **`failureLine` / `describeError`**: format failed-request log lines, including the `cause` of a `fetch failed` error.
- **`startTraffic(base)`**: runs `LOADERS` concurrent loops of `GET /` through the edge. It records `statuses`, `errors` and `failures`, and returns a `stop()` function.
- **`watchOldPods(oldPods, records)`**: follows each old pod's logs, watches pod exit codes, and samples the ready endpoints to note when each pod drops out. It returns the child processes to kill and a `stopSampling` function. The rest of this function, and the remaining drill logic, is not covered here.

## Relationships
- Imports `call`, `jsonHeaders` and `signUpAndLogIn` from `tests/replicas/support/client.ts`, and `openEventStream` and `HeldStream` from `tests/replicas/support/event-stream.ts`. It uses `runSupportProcess` from `tests/replicas/support/run-process.ts`.
- Uses `retryUntil` from `tests/support/eventually.ts` and `bootableEnvironment` from `tests/support/spawned-app.ts` (via the `@tests/*` alias).
- Uses `probeFrom` from `k8s/probe.ts` for the connectivity checks of pods without an allow rule.
- The NetworkPolicy checks target `k8s/base/networkpolicy.yaml`. `k8s/overlays/kind/backend-traffic-policy.yaml` is a related kind overlay.
- `src/infrastructure/adapters/logger.ts` is a graph neighbor. No use of it is visible in the shown portion.

## Notes
- The drill checks (from the header): no request fails during the restart; old pods exit 0 within the grace period with no forced-exit log line; each old pod leaves the ready endpoints well before it stops; the drain `retry:` reaches a stream held on an old pod; a frame crosses pods on a new pod's stream; and unlabelled pods cannot reach app, mongo or cache while the worker, worker-heavy and cron labels can still reach mongo and cache.
- The notifications cross-pod check is skipped when the app has no notifications.
- Run it through `rig.sh`, which supplies the `RIG_*` environment. With an empty `KUBECONFIG` or `CONTEXT` default, the kubectl calls would not target the rig.
- Further reading: `docs/operate/hosting.md`.
