---
source: k8s/probe.ts
source_sha256: 8a0ddce6c9f831e968e081db418e25fa79519ab728543a477ae951a9966e36a4
context_sha256: bbd7b25da0bf935fa4cb1a533a5fe53f5858bc515eaa47d57b6e65b2b9aff817
generated_at: 2026-12-14T10:01:14.096281+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/probe.ts

## Purpose
Runs a single TCP connection probe from a throwaway pod inside the rig's Kubernetes namespace, so the drill can check NetworkPolicy behavior. It deliberately avoids `kubectl run -i --rm`, whose attach can lose output when the pod finishes before the stream attaches. Instead the pod runs detached, its phase is polled, and its log is read afterwards.

## Key elements
- `Kubectl` — type for a function that takes an args array, runs kubectl against the rig, and resolves with stdout.
- `ProbeTiming` — `{ pollMs, deadlineMs }`: how often the pod phase is read and how long the pod may take to end. The default is 500 ms polling with a 60 s deadline.
- `ProbeSpec` — `{ name, role, image, target }`:
  - `name` is the pod name suffix, unique per probe.
  - `role` is set as the `app.kubernetes.io/name` label, which decides which allow rules match.
  - `image` must contain `node`.
  - `target` is `host:port`.
- `probeFrom(kubectl, spec, timing?)` — the only export of behavior. It does the following:
  1. Creates pod `netpol-probe-<name>` with `kubectl run` and a small inline `node -e` script that opens a TCP connection.
  2. Polls the pod's phase through `retryUntil` until it is `Succeeded` or `Failed`.
  3. Reads the pod's log and returns its last line, which is `OPEN`, `TIMEOUT` or `ERROR <code>`.
  4. Deletes the pod in `.finally`, using `--ignore-not-found --wait=false`.
- `PROBE_TIMEOUT_S` (5 s) — the socket timeout after which the probe reports `TIMEOUT`.

## Relationships
- `k8s/drill.ts` — supplies the `Kubectl` runner (per the type's doc comment) and uses `probeFrom` for its NetworkPolicy checks. The module header says nine probes run at once.
- `tests/support/eventually.ts` — provides `retryUntil`, which re-runs the phase check until it resolves or the deadline passes.
- `tests/unit/k8s/probe.test.ts` — tests this module. The `timing` parameter exists so a test can pass short intervals.

## Notes
- A NetworkPolicy drops packets silently, so a blocked target shows up as `TIMEOUT`, not a refusal.
- The script exits 0 for every outcome, so only a pod that could not start ends `Failed`.
- `probeFrom` throws if the pod ends `Failed`, never ends (the message names its last phase), or ends `Succeeded` with an empty log. The message carries the phase and the log, so a probe that did not run is not mistaken for a verdict.
- The log is read for `Failed` pods too, because it says why they failed.
- The namespace enforces Pod Security `restricted`, so the pod gets `--overrides` setting:
  - `runAsNonRoot`
  - `runAsUser: 1000`
  - the `RuntimeDefault` seccomp profile
  - no privilege escalation
  - all capabilities dropped
- The container name equals the pod name. `--override-type=strategic` merges the container by that name, where the default `merge` would replace the whole container list and drop the image.
- `--image-pull-policy=Never` is used because the image is already loaded on the node and there is no registry for `localhost/…`.
- `host` and `port` are interpolated straight into the inline script without escaping, so `target` must be trusted, well-formed `host:port` input.
