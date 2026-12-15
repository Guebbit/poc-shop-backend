---
source: k8s/base/setup.yaml
source_sha256: 5c5d51c3a21ca01ab557108585044d62fa98cc21967436db35d03979c3b8fd6b
context_sha256: 63e3e906fff3bb4c1b801e8a3187a867e11d7f3d32765a9308db3414633da41e
generated_at: 2026-12-14T09:59:41.254241+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/setup.yaml

## Purpose
A Kubernetes `Job` named `setup` that runs the one-time-per-release initialization before the app rolls out: it syncs Mongo indexes, bootstraps access data, and syncs the media bucket's website config and fixture images. It is the k8s counterpart of compose's `setup` service (same command as `compose.production.yaml`).

## Key elements
- **Job `setup`**: `backoffLimit: 6`, `restartPolicy: OnFailure`. The comments say it retries because the media bucket may not answer yet on a fresh apply.
- **Container `setup`** (image `boilerplate-app`): `args` run three scripts in order, chained with `&&`:
  1. `scripts/db/sync-indexes.ts`
  2. `src/modules/access/scripts/bootstrap-access.ts`
  3. `scripts/db/sync-media.ts`

  Using `args` rather than `command` keeps the image's dumb-init `ENTRYPOINT`.
- **Config**: `envFrom` loads the ConfigMaps `app-env` and `edge-env`. `NODE_SERVICE_NAME` is set to `api-setup`.
- **Secrets**: the Secret `app-secrets` is mounted read-only at `/run/secrets` (`defaultMode: 0444`).
- **Hardening**: runs as non-root UID/GID 1000 with the `RuntimeDefault` seccomp profile. It has a read-only root filesystem, no privilege escalation, all capabilities dropped, and no service-account token. A 64Mi `emptyDir` is mounted at `/tmp`.
- **Resources**: requests are 100m CPU and 640Mi memory. The memory limit is 1Gi, with no CPU limit.

## Relationships
- **`k8s/base/mongo.yaml`** and **`k8s/base/media.yaml`**: the Job's targets. The header comment says it needs only Mongo and the `media` bucket, and no Redis or volume.
- **`k8s/base/kustomization.yaml`**: presumably lists this file as a base resource. The Job itself carries no kustomize-specific fields.
- **`k8s/.kube-linter.yaml`**: lint configuration for the k8s manifests. The hardening settings above (non-root, read-only filesystem, resource requests and limits) are the kind of thing it checks.
- **`app-env`, `edge-env`, `app-secrets`**: referenced by name but defined elsewhere, not in this file.

## Notes
- A Job's pod template is immutable. To re-run it, for example with a new image, delete the Job and apply it again.
- `k8s/rig.sh` never needs to do this, because `up` always starts a fresh cluster.
- The secrets mount is needed because the config loader requires certain keys. No upload secret beyond those is needed.
- The `&&` chain stops at the first failing script, and `restartPolicy: OnFailure` then restarts the whole sequence. Each script therefore has to be safe to repeat.
