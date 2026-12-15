---
source: k8s/base/app.yaml
source_sha256: 7232634c54c5d09f1e3e5bae9b095b64d46ae7e230076c0df8766f20a593d78c
context_sha256: 8217a6e70d291c109595e06796b159561a0540953661d32d91b9add8cfc6d5cb
generated_at: 2026-12-14T09:58:12.130447+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/app.yaml

## Purpose
Defines the HTTP API workload for the Kubernetes base layer: a three-replica `app` Deployment, the ClusterIP Service in front of it, and the `data` PersistentVolumeClaim for stored files. Its comments tie each setting back to the Docker Compose equivalent (e.g. `x-hardening` in `compose.production.yaml`).

## Key elements
- **Deployment `app`**
  - 3 replicas, rolling update with `maxSurge: 1` / `maxUnavailable: 0`, so all copies keep serving during a restart.
  - `terminationGracePeriodSeconds: 30` must exceed the 5 s lame-duck delay plus the 15 s drain.
  - Pod security: `automountServiceAccountToken: false`, non-root uid/gid/fsGroup 1000, `RuntimeDefault` seccomp.
  - Container `app` (image `boilerplate-app`, port `http` = 3000) uses `envFrom` the ConfigMaps `app-env` and `edge-env`. It sets `args` rather than `command`, so the image's dumb-init ENTRYPOINT stays PID 1.
  - Resources: requests 100m CPU / 640Mi memory; limit 1Gi memory; no CPU limit.
  - Hardening: read-only root filesystem, no privilege escalation, all capabilities dropped.
  - Probes:
    - Startup: `/livez`, every 5 s, up to 36 failures (3 min boot budget).
    - Liveness: `/livez`, every 10 s, 3 failures.
    - Readiness: `/readyz`, every 2 s, fails on the first miss.
  - Volumes:
    - `tmp`: emptyDir, 64Mi, at `/tmp`.
    - `secrets`: Secret `app-secrets`, mode 0444, read-only at `/run/secrets`.
    - `data`: the PVC, mounted at `/app/tmp/storage` (subPath `storage`) and `/app/tmp/quarantine` (subPath `quarantine`).
- **Service `app`**: ClusterIP, port 3000 to the `http` target port. Selects on `app.kubernetes.io/name: app`, so only Ready pods receive traffic.
- **PVC `data`**: 1Gi, `ReadWriteOnce`.

## Relationships
- `kustomization.yaml` in the same directory presumably assembles this file with the other base manifests.
- The ConfigMaps `app-env` and `edge-env` and the Secret `app-secrets` are referenced by name and are not defined here.
- The comments say the stored images live in the `media` bucket (see `media.yaml`) and not on the PVC.
- `k8s/components/gateway/httproute.yaml` is the likely consumer of the `app` Service, though this file does not show it.
- `k8s/.kube-linter.yaml` is the lint config for these manifests. The security settings here (non-root, read-only root, dropped capabilities) are consistent with what such linting checks.
- `cache.yaml`, `cron.yaml`, `mongo.yaml` and `worker.yaml` are sibling workloads. The `boilerplate/stage: app` label distinguishes this one.

## Notes
- The PVC is `ReadWriteOnce`, which works only because the rig is single-node. A multi-node cluster needs a ReadWriteMany class for the stored files and quarantine.
- No CPU limit is set on purpose, because a throttled event loop looks like a hang.
- The 1Gi memory limit is paired with a 640 MB heap cap (`NODE_OPTIONS` in `app.env`). The comments report that 512Mi is OOMKilled at boot.
- Liveness never checks dependencies, so a database outage does not restart healthy pods.
- `emptyDir` cannot be `noexec`, unlike compose's tmpfs. Nothing runs from `/tmp`.
- No `/dev/shm` mount is provided. It is only needed for Chromium (the `browser` module's PDFs), and the comments say to add a `medium: Memory` emptyDir if that applies.
