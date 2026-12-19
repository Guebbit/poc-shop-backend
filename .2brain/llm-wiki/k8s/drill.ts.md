---
source: k8s/drill.ts
<<<<<<< HEAD
source_sha256: 8f8ccfb6eda18c73c180acd59c7d100cc6cb26bdc9aaa5c5a6721d4146a00d96
context_sha256: 3fb986af2f7aa233155bf20bafb132804fb5ca7b57dd66deefdb79baf9d983c1
generated_at: 2026-12-14T10:00:45.184026+00:00
=======
source_sha256: ac1e2398fb4747e23b6c389c13ab69aed5f8b1439a9fc591a3d4ef388b8680af
context_sha256: 3fb986af2f7aa233155bf20bafb132804fb5ca7b57dd66deefdb79baf9d983c1
generated_at: 2026-12-19T06:00:00.885488+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# k8s/drill.ts

## Purpose
<<<<<<< HEAD
A `tsx` command-line script, run by `k8s/rig.sh drill` against the kind cluster that `rig.sh up` created. It performs a rolling restart of `app` under steady traffic and checks that the restart is graceful: no failed requests, clean pod exits, and a drain `retry:` on streams. It also checks a cross-pod frame on a notifications stream and the NetworkPolicy rules. It prints a verdict per check and exits 1 if any check fails.

## Key elements
- **Config constants**: `KUBECONFIG`, `CONTEXT`, `NAMESPACE` and `EDGE` come from `RIG_KUBECONFIG`, `RIG_CONTEXT`, `RIG_NAMESPACE` and `RIG_PORT`. The tuning values are `GRACE_MS` (30 s, mirrors `terminationGracePeriodSeconds` in `k8s/base/app.yaml`), `LOADERS`, `LOADER_PAUSE_MS`, `MIN_DRAIN_GAP_MS` (1 s) and `ENDPOINT_SAMPLE_MS`.
- `say`: writes a line to stdout.
- `Check`: a verdict with `name`, `ok`, an optional `skipped` flag (printed as `SKIP`, never as a pass) and `detail`.
- `PodRecord`: per-pod exit code, exit time, the time it dropped out of the ready endpoints, and its accumulated log.
- `kubectl(args)`: runs kubectl with the rig's kubeconfig, context and namespace, and resolves with stdout.
- `kubectlStream(args, onLine)`: spawns a long-running kubectl and passes each stdout line to a callback.
- `readyPods()`: the Ready `app` pods, oldest first.
- `readyEndpoints()`: the pods listed as ready in the `app` Service's EndpointSlices.
- `portForward(pod, remotePort)`: forwards a random local port to one specific pod and returns the base URL and the child process.
- `startTraffic(base)`: runs 4 loaders sending `GET /` through the edge. It collects statuses and errors and exposes `stop()`.
- `watchOldPods(oldPods, records)`: follows each old pod's logs, watches container exit codes, and samples the endpoints to record when each pod leaves them. It returns the child processes and `stopSampling`.
- `checkOldPods(records)`: turns the records into `Check`s covering exit code 0, no "Graceful shutdown timeout" log line, and the gap between leaving the endpoints and exiting (at least `MIN_DRAIN_GAP_MS`).

The rest of the file is not shown here. Its header documents the stream, cross-pod frame and NetworkPolicy checks.

## Relationships
- `./probe` supplies `probeFrom`, imported for the NetworkPolicy connectivity checks. The header describes these as a pod with no allow rule failing to open connections to app, mongo and cache, while the worker, worker-heavy and cron labels still reach mongo and cache.
- `tests/replicas/support/client`: `call`, `jsonHeaders` and `signUpAndLogIn` handle HTTP requests and account setup. `call` is used by the traffic loaders.
- `tests/replicas/support/event-stream`: `openEventStream` and `HeldStream` hold the SSE streams on old and new pods.
- `tests/replicas/support/run-process`: `runSupportProcess` runs support processes. The header says the drill reuses this suite's support code to grant the operator role in Mongo.
- `tests/support/eventually` (imported as `@tests/eventually`): `retryUntil` polls for conditions.
- `tests/support/spawned-app` (imported as `@tests/spawned-app`): `bootableEnvironment`.
- `src/infrastructure/adapters/logger.ts` is listed as a graph neighbor, but no direct use of it appears in the visible part of the file.

## Notes
- Every kubectl call passes `--context`, so the drill cannot reach another cluster. `RIG_CONTEXT` and `RIG_KUBECONFIG` default to empty strings, so they must be set (by `rig.sh`).
- `port-forward` is used to reach a specific pod; going through the Service could land on any pod.
- The drain-gap check treats a missing exit or drop time (`NaN`) as a failure.
- Further documentation: `docs/operate/hosting.md`.
=======
An executable `tsx` script (run by `k8s/rig.sh drill` against the kind cluster that `rig.sh up` created) that checks graceful shutdown and network isolation. It performs a rolling restart of `app` under steady traffic, then verifies a drain `retry:` on observability's stream. It exits 1 when any check fails.

## Key elements
- **Config constants**: `KUBECONFIG`, `CONTEXT` and `NAMESPACE` (default `boilerplate`) come from `RIG_*` env vars. `EDGE` is `http://127.0.0.1:${RIG_PORT ?? 3072}`. Tuning values are `GRACE_MS` (30 s, matching `terminationGracePeriodSeconds` of `app`), `LOADERS` (4), `LOADER_PAUSE_MS`, `MIN_DRAIN_GAP_MS` (1 s) and `ENDPOINT_SAMPLE_MS` (250 ms). The idle-gap phase uses `IDLE_GAP_REQUESTS` (10) and `IDLE_GAP_MS` (5200, just above the app's 5 s keep-alive).
- `say`: writes a line to stdout.
- `Check` and `PodRecord`: `Check` is a verdict (`name`, `ok`, `detail`). `PodRecord` holds a pod's `exitCode`, `exitAt`, `droppedAt` (when it left the ready endpoints) and its accumulated `log`.
- `kubectl(args)`: runs kubectl via `execFile` and resolves with stdout. Every call passes `--kubeconfig`, `--context` and `-n`, so the drill cannot reach another cluster.
- `kubectlStream(args, onLine)`: spawns a long-running kubectl and feeds complete stdout lines to a callback.
- `readyPods()`: names of Ready app pods, oldest first.
- `readyEndpoints()`: pod names that are ready in the `app` Service's EndpointSlices.
- `portForward(pod, remotePort)`: forwards a random local port to one specific pod and returns `{ base, child }`. It parses kubectl's "Forwarding from" line to find the port.
- `failureLine` and `describeError`: format failure log lines. `describeError` unwraps `cause`, because fetch reports network failures only as "fetch failed".
- `Traffic` and `startTraffic(base)`: `LOADERS` concurrent loops send `GET /` through the edge. They record statuses, errors and one line per non-2xx or unanswered request, and expose `stop()`.
- `watchOldPods(oldPods, records)`: follows each old pod's logs, watches pod updates for container exit codes, and samples endpoints to stamp `droppedAt`. It returns the child processes and a `stopSampling` function.

The visible portion ends partway through `watchOldPods`, so the rest of the drill flow is not described here.

## Relationships
- `k8s/probe.ts`: imports `probeFrom`.
- `tests/replicas/support/client.ts`: provides `call`, `jsonHeaders` and `signUpAndLogIn`. `call` is used by the traffic loaders.
- `tests/replicas/support/event-stream.ts`: provides `openEventStream`, the stream reader used for the drain `retry:` check.
- `tests/replicas/support/run-process.ts`: provides `runSupportProcess`.
- `tests/support/eventually.ts`: provides `retryUntil`, imported via the `@tests/eventually` alias.
- `tests/support/spawned-app.ts`: provides `bootableEnvironment`, imported via the `@tests/spawned-app` alias.
- `src/infrastructure/adapters/logger.ts`: no use is visible in the shown portion.

## Notes
- The header states the checks: no failed requests during the restart, old pods exit 0 within the grace period with no forced-exit log line, each old pod leaves the ready endpoints well before it stops, the drain `retry:` reaches a held stream, and NetworkPolicy blocks unallowed pods. The NetworkPolicy check also expects the worker, worker-heavy and cron labels to still reach mongo and cache.
- `GRACE_MS` duplicates the value in `k8s/base/app.yaml`, so the two must be kept in sync by hand.
- The script targets the cluster through its `RIG_*` env vars, which `rig.sh` supplies.
>>>>>>> core
