---
source: k8s/base/mongo.yaml
source_sha256: e5eb012445ab849cf1796e44ae85861dd0db8c70b7ba0bf240dbe18e83a793f1
context_sha256: 9b94c020c2839d2c249e2358bd1c6829821d84510e218b9f1bcae474bdf0f0ef
generated_at: 2026-12-19T10:31:54.481193+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/mongo.yaml

## Purpose
Kubernetes base manifest that runs MongoDB as a single-member replica set (`rs0`). The app uses transactions, which need a replica set even with one node. The rig has no TLS and no auth: it is one namespace, one node, and nothing is published. A real deployment supplies its own managed Mongo and sets `NODE_DB_URI`. The init Job here is the Kubernetes counterpart of the compose-based replica set init script.

## Key elements
- **StatefulSet `mongo`** (1 replica)
  - Runs `mongod --replSet rs0 --bind_ip_all` from the `mongo:9.0.8` image, pinned by digest.
  - Port 27017 is named `mongo`.
  - Requests 100m CPU and 256Mi memory. The memory limit is 1Gi.
  - The readiness probe runs `mongosh` `ping` every 5s.
  - A 2Gi `ReadWriteOnce` `data` claim is mounted at `/data/db`. An `emptyDir` `tmp` volume is mounted at `/tmp`.
  - Hardening: `automountServiceAccountToken: false`, `runAsNonRoot` as uid/gid 999, `fsGroup: 999`, and the `RuntimeDefault` seccomp profile. The container has `readOnlyRootFilesystem`, no privilege escalation, and all capabilities dropped.
- **Service `mongo`**
  - Headless (`clusterIP: None`), so `mongo-0.mongo` resolves to the pod.
  - `publishNotReadyAddresses: true`.
  - Exposes port 27017, targeting the named port `mongo`.
- **Job `mongo-init`**
  - Runs a bash script with `backoffLimit: 6` and `restartPolicy: OnFailure`.
  - The script waits for `ping` on `mongo-0.mongo`. It then runs `rs.status()`, and if that throws it runs `rs.initiate` with member host `mongo-0.mongo:27017`. Finally it polls until the node reports `ismaster`.
  - It uses the same uid/gid 999 and the same pinned image. `HOME=/tmp` is backed by an `emptyDir`. Requests are 50m CPU and 128Mi memory, with a 576Mi memory limit.

## Relationships
- Part of the `k8s/base` kustomize base, so it is presumably listed in `k8s/base/kustomization.yaml`.
- `k8s/base/networkpolicy.yaml` and `k8s/base/setup.yaml` are neighbors in the same base. The file's content does not show how they interact with it.
- `k8s/.kube-linter.yaml` is the linter config for these manifests. The hardening settings here (non-root, read-only root filesystem, dropped capabilities, resource requests and limits) are what such lint checks look at.

## Notes
- `publishNotReadyAddresses` is needed because the init Job must reach the member before it is Ready. The replica set member host is the same `mongo-0.mongo` DNS name, not `localhost`, so drivers in other pods can connect.
- Readiness uses `ping`, which answers before a primary is elected. Waiting for the primary is the init Job's job, not the probe's.
- The init Job is idempotent: `rs.status()` throwing means the set is not yet initiated.
- The Job's 576Mi limit is twice the measured mongosh peak of about 273 MiB RSS. An OOM there would therefore indicate a real change, not something to absorb through the 6 retries.
- The root filesystem is read-only, so mongod's unix socket and mongosh history rely on the `/tmp` `emptyDir`.
- The mongod container's `HOME` stays at `/data/db`, where mongosh keeps `.mongodb`.
