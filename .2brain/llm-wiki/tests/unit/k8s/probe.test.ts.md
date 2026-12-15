---
source: tests/unit/k8s/probe.test.ts
source_sha256: 017049bc951c1d1184d90b57989062aa36db3de23eaa4b9a62272cd6a3c7bd93
context_sha256: 76f749d2615482cb595c90e97d2f1ba9d79fc98cd9e182787908c3ac2b34c1b0
generated_at: 2026-12-14T16:31:45.901244+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/k8s/probe.test.ts

## Purpose
Unit tests for `probeFrom` from `k8s/probe.ts`. They check that a network-policy probe pod is created, awaited, read and cleaned up correctly, using a fake `kubectl` instead of a real cluster.

## Key elements
- `FakePod` — describes the fake cluster's answer: `phases` (reported in turn by `get`, the last one repeating) and the pod `log`.
- `fakeKubectl(pod)` — returns `{ run, calls }`. `run` is a `Kubectl` that records every argument list. It answers `get` with the next phase, `logs` with the log, and anything else with `''`.
- `spec` — a probe of the `cron` role towards `mongo:27017` (name `x-0`, image `localhost/app:rig`).
- `fast` — `{ pollMs: 1, deadlineMs: 50 }`, so a stuck pod fails quickly.
- `describe('probeFrom')` cases:
  - Happy path: the call sequence is `run`, `get` ×3, `logs`, `delete`, and the verdict is `OPEN`. The `run` call has no `-i` or `--rm` and includes `--labels=app.kubernetes.io/name=cron`.
  - The `--overrides=` JSON satisfies the restricted Pod Security level: `runAsNonRoot`, a `RuntimeDefault` seccomp profile, `allowPrivilegeEscalation: false`, and all capabilities dropped. The container is named `netpol-probe-x-0`.
  - The verdict is the last log line (`warning\nTIMEOUT\n` gives `TIMEOUT`).
  - A pod that ends `Failed` rejects with `ended Failed, log: …`, and the last call is `delete`.
  - An empty log after `Succeeded` rejects with `ended Succeeded, log: (empty)`, and the last call is `delete` with `--ignore-not-found`.
  - A pod that never ends rejects with `is Running`. Its logs are never read, and it is still deleted.

## Relationships
- Imports `probeFrom` and the `Kubectl` type from `k8s/probe.ts`. `probeFrom` takes the kubectl runner, the spec and the timing options, which lets the tests inject the fake.

## Notes
- Tests return promises instead of using `async`/`await`.
- Every outcome is expected to end with a `delete`, including failures and timeouts.
