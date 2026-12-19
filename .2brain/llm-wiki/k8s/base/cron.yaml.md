---
source: k8s/base/cron.yaml
source_sha256: d82b7a9a2903b5ac26b34ae648a14c2c5bf494ec4c54308d8c006143c9f32ff3
context_sha256: 8792591442166fe674316b18567118ac5cd59d5453bb6b79ff9ace86b6a3d986
generated_at: 2026-12-19T10:31:11.700912+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/cron.yaml

## Purpose
Defines the `cron` Deployment: a single supercronic scheduler that runs the module-declared jobs from the app image. It is one Deployment, not a Kubernetes CronJob per schedule. Supercronic is already the scheduler, and one container gives every job the same environment, volumes and health check as compose's `cron` service.

## Key elements
- **Deployment `cron`** with `replicas: 1` and `strategy: Recreate`. A second or overlapping scheduler would run every job twice, and a rolling update would briefly run two.
- **Container command** (`args`, so the image's dumb-init stays PID 1). It runs `node --import tsx scripts/ops/check-config.ts`, then `exec supercronic -passthrough-logs -prometheus-listen-address 127.0.0.1:9746 /app/crontab`. The config check runs first because supercronic would stay alive and look healthy even if every job refused a bad environment.
- **Image** `boilerplate-app`, with `NODE_SERVICE_NAME=api-cron`. Environment comes from the `app-env` and `edge-env` ConfigMaps.
- **Resources**: requests are 50m CPU and 640Mi memory. The limit is 4Gi memory, with no CPU limit. The limit covers the scheduler plus all concurrently running jobs, since each job is its own `node` process of about 560 MB. A 1Gi limit was OOMKilled within minutes on the rig.
- **Liveness probe**: an `exec` probe that runs `node -e fetch(...)` against `http://127.0.0.1:9746/health`. It uses 30s initial delay, 30s period, 5s timeout and 3 failures.
- **Security**: runs as non-root uid/gid 1000 with `fsGroup` 1000, a `RuntimeDefault` seccomp profile, a read-only root filesystem, no privilege escalation, all capabilities dropped, and no service account token mounted.
- **Volumes**:
  - `tmp`: emptyDir, 64Mi, mounted at `/tmp`.
  - `secrets`: Secret `app-secrets`, mounted read-only at `/run/secrets`.
  - `data`: PVC `data`, mounted twice via subPaths at `/app/tmp/storage` (`storage`) and `/app/tmp/quarantine` (`quarantine`).
  - `crontab`: ConfigMap `crontab`, mounted at `/app/crontab` via subPath `crontab`, read-only.

## Relationships
- **compose.production.yaml**: the container command is the same line as compose's `cron` service, and the health check mirrors compose's `node -e fetch` check.
- **k8s/base/app.yaml**: uses the same `boilerplate-app` image and the same `app-env`, `app-secrets` and `data` resources. The jobs sweep files the app writes (`reap:quarantine`, exports), which is why the `data` claim is mounted.
- **k8s/base/media.yaml**: the images live in the `media` bucket, which `reap:orphaned-images` reaches over S3. They are not on the mounted volume.
- **k8s/base/kustomization.yaml**: the base kustomization includes this resource. The `crontab` ConfigMap it mounts is generated from `k8s/base/crontab`.

## Notes
- The crontab is generated from the job declarations. `npm run regenerate` writes `k8s/base/crontab`, so edit the job declarations rather than the crontab.
- The liveness probe has to be an `exec` probe. Supercronic listens on loopback inside the pod, which the kubelet's HTTP probe cannot reach, and the image has no curl.
- Keep the memory limit sized for several simultaneous `node` jobs. The minute and five-minute marks fire several jobs together.
