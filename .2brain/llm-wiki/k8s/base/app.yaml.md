---
source: k8s/base/app.yaml
source_sha256: 7232634c54c5d09f1e3e5bae9b095b64d46ae7e230076c0df8766f20a593d78c
context_sha256: 41be186cf25b9c65321aa284ccc23a598ceba050a6f97c55fc55c7eebc1c2ebd
generated_at: 2026-12-19T10:30:52.221717+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/app.yaml

## Purpose
Kubernetes base manifest for the HTTP API (`app`). It defines a three-replica Deployment, a ClusterIP Service in front of it, and a PersistentVolumeClaim for stored files and quarantine. It is the Kubernetes counterpart of the compose setup, and its comments note which compose setting each choice replaces.

## Key elements
- **Deployment `app`** (3 replicas)
  - Rolling update with `maxSurge: 1` and `maxUnavailable: 0`, so all three copies keep serving until the replacement is Ready.
  - `automountServiceAccountToken: false`, because the app never talks to Kubernetes.
  - `terminationGracePeriodSeconds: 30`. This must stay above the lame-duck delay (5 s) plus the drain (up to 15 s).
  - Pod security: non-root, uid/gid/fsGroup 1000, `RuntimeDefault` seccomp.
  - Container `app`:
    - Image `boilerplate-app`, port 3000 (named `http`).
    - Config comes from `envFrom` ConfigMaps `app-env` and `edge-env`.
    - Resources: requests of 100m CPU and 640Mi memory, a 1Gi memory limit, and no CPU limit.
    - Container security: read-only root filesystem, no privilege escalation, all capabilities dropped.
- **Probes**
  - Startup: `/livez`, every 5 s, up to 36 failures (a 3-minute boot budget).
  - Liveness: `/livez`, every 10 s, 3 failures.
  - Readiness: `/readyz`, every 2 s, fails on the first miss.
- **Volumes**
  - `tmp`: emptyDir at `/tmp`, 64Mi limit.
  - `secrets`: Secret `app-secrets` at `/run/secrets`, read-only, mode 0444.
  - `data`: PVC `data`, mounted at `/app/tmp/storage` (subPath `storage`) and `/app/tmp/quarantine` (subPath `quarantine`).
- **Service `app`**: ClusterIP, port 3000 to the `http` target port. Only Ready pods are behind it.
- **PVC `data`**: ReadWriteOnce, 1Gi.

## Relationships
- **`Dockerfile`**: the manifest assumes the image's `node` user is uid/gid 1000. It uses `args`, not `command`, so the image ENTRYPOINT (dumb-init as PID 1) stays and SIGTERM reaches Node. The Dockerfile creates the storage and quarantine paths.
- **`compose.production.yaml`**: the read-only root, dropped capabilities and no-privilege-gain settings mirror its `x-hardening`. Compose uses two named volumes where this file uses one claim with two subPaths, and its `/tmp` tmpfs can be `noexec` while an emptyDir cannot.
- **`src/infrastructure/runtime/server-lifecycle.ts`**: implements the SIGTERM sequence (lame-duck delay, drain, exit 0) that the grace period is sized for. `/readyz` returns 503 once draining starts.
- **`docs/operate/health-checks.md`**: the reason liveness never checks dependencies.
- **`k8s/base/kustomization.yaml`**: presumably lists this file as a resource. The `app-env` and `edge-env` ConfigMaps and the `app-secrets` Secret must be provided elsewhere.
- **`k8s/components/gateway/httproute.yaml`, `k8s/components/gateway/networkpolicy.yaml`**: the Service `app` and the app's pod labels are the natural attachment points for gateway routing and network policy.
- **`k8s/base/media.yaml`**: the images live in the `media` bucket, not on the `data` claim.
- **`k8s/base/worker.yaml`, `k8s/base/worker-heavy.yaml`, `k8s/base/cron.yaml`**: sibling workloads in the same base. The `boilerplate/stage: app` label tells this Deployment apart from them.
- **`k8s/base/namespace.yaml`, `k8s/.kube-linter.yaml`**: the namespace holds these resources, and the linter config covers the manifests.

## Notes
- The memory sizing is measured: the heap is capped at 640 MB via `NODE_OPTIONS` in app.env. Peak usage was 676 MB with a 384 MB heap, and about 180 MB sits outside the heap. 512Mi is OOMKilled at boot, and 768Mi would leave under 100 MB of headroom.
- The PVC is ReadWriteOnce, which works only because every pod shares one node on the one-node rig. A multi-node cluster needs a ReadWriteMany class for stored files and quarantine.
- There is no `/dev/shm` mount. It matters only to Chromium (the `browser` module's PDFs). Where the image carries Chromium, add a `medium: Memory` emptyDir at `/dev/shm`.
- Mounting the Secret at `/run/secrets` avoids a collision with `/var/run/secrets`, which is free because the service-account token is not mounted.
