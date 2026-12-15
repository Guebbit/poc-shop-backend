---
source: k8s/base/mongo.yaml
source_sha256: e5eb012445ab849cf1796e44ae85861dd0db8c70b7ba0bf240dbe18e83a793f1
context_sha256: 62efea9b3b295af2e984c501b042d2d1ae88e1260af0cb8a237f0e5d260f3ba9
generated_at: 2026-12-14T09:59:17.148896+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/mongo.yaml

## Purpose
Kubernetes base manifests for the MongoDB the rig runs: a single-member replica set (`--replSet rs0`), because the app uses transactions, which require a replica set. There is no TLS and no auth (one namespace, one node, nothing published). A real deployment brings its own managed Mongo and sets `NODE_DB_URI`. The file's header comment says `docker/mongo-rs-init.sh` is the Compose version of the init Job.

## Key elements
- **StatefulSet `mongo`** (1 replica, `serviceName: mongo`)
  - Runs `mongo:9.0.8`, pinned by digest, with args `mongod --replSet rs0 --bind_ip_all`. Port 27017 is named `mongo`.
  - Pod and container are hardened:
    - runs as uid/gid 999 and non-root, with `fsGroup: 999`;
    - `RuntimeDefault` seccomp;
    - no privilege escalation, all capabilities dropped, read-only root filesystem;
    - `automountServiceAccountToken: false`.
  - Writable paths are the `data` PVC (2Gi, `ReadWriteOnce`, mounted at `/data/db`) and an `emptyDir` at `/tmp` (mongod's unix socket).
  - Requests are 100m CPU and 256Mi memory; the memory limit is 1Gi.
  - The readiness probe runs `mongosh` with `db.adminCommand('ping')`. It passes before the set has a primary.
- **Service `mongo`**: headless (`clusterIP: None`) with `publishNotReadyAddresses: true`. `mongo-0.mongo` resolves to the pod, and that is the replica set host name.
- **Job `mongo-init`** (`backoffLimit: 6`, `restartPolicy: OnFailure`)
  - Uses the same image and uid, with `HOME=/tmp` on an `emptyDir` because mongosh writes its history under HOME.
  - A bash script does three things in order:
    1. Waits for `mongo-0.mongo` to answer ping.
    2. Runs `rs.status()`. If that throws, it calls `rs.initiate` with member `mongo-0.mongo:27017`; otherwise it reports the set already initiated.
    3. Waits until `rs.isMaster().ismaster` is true.
  - Memory limit is 576Mi, twice the ~273 MiB RSS measured for mongosh.

## Relationships
The graph neighbors are `k8s/.kube-linter.yaml`, `k8s/base/app.yaml`, `k8s/base/kustomization.yaml`, `k8s/base/networkpolicy.yaml` and `k8s/base/setup.yaml`. This file does not reference any of them directly. They are presumably the app, kustomize, network policy, setup and lint configuration for this base. The only external reference in the file is the `NODE_DB_URI` setting, which a deployment uses to point the app at its own Mongo.

## Notes
- The replica set host is the StatefulSet DNS name (`mongo-0.mongo`), not `localhost`, so drivers in other pods can reach the member.
- `publishNotReadyAddresses` is needed because the init Job must reach the member before it is Ready. Readiness only checks `ping`, so a Ready pod does not mean a primary exists. The init Job waits for the primary.
- The init Job is idempotent: `rs.status()` throwing on an uninitiated set is the signal to initiate.
- The read-only root filesystem only works because of the `/tmp` emptyDir and the writable `/data/db` claim. Any new writable path needs its own mount.
