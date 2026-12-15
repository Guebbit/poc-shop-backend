---
source: k8s/base/cron.yaml
source_sha256: d82b7a9a2903b5ac26b34ae648a14c2c5bf494ec4c54308d8c006143c9f32ff3
context_sha256: 9a7dabda63cad63611273480d8b0812f2e02cc68b4a7d8d7d7a36ffcb3c156ff
generated_at: 2026-12-14T09:58:33.843378+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/cron.yaml

## Purpose
Defines the `cron` Deployment: a single pod that runs supercronic as the job scheduler for the module-declared jobs, using the same app image as the rest of the stack. It is deliberately one Deployment rather than one Kubernetes CronJob per schedule, so every job shares one environment, set of volumes and health check (mirroring compose's `cron` service).

## Key elements
- **Deployment `cron`**: `replicas: 1` with `strategy: Recreate`, so two schedulers never run side by side, even during a rollout.
- **Container command**: `sh -c` runs `node --import tsx scripts/ops/check-config.ts && exec supercronic -passthrough-logs -prometheus-listen-address 127.0.0.1:9746 /app/crontab`.
  - `args` is used so dumb-init stays PID 1.
  - `check-config` runs first so a bad environment fails the pod, because supercronic alone would stay alive and look healthy.
  - `exec` lets supercronic receive the stop signal.
- **Environment**: `envFrom` the `app-env` and `edge-env` ConfigMaps, plus `NODE_SERVICE_NAME=api-cron`.
- **Resources**: requests are 50m CPU and 640Mi memory; the memory limit is 4Gi. The limit has to cover the scheduler plus all concurrently running jobs, since each job is its own `node` process of roughly 560 MB.
- **livenessProbe**: an `exec` probe that runs `node -e fetch(...)` against `http://127.0.0.1:9746/health`. It checks every 30s after a 30s initial delay, with a 5s timeout and 3 failures allowed.
- **Security**: runs as non-root uid/gid 1000 with `fsGroup` 1000 and a `RuntimeDefault` seccomp profile. The container has a read-only root filesystem, no privilege escalation and all capabilities dropped. The service account token is not mounted.
- **Volumes**:
  - `tmp`: an emptyDir limited to 64Mi, mounted at `/tmp`.
  - `secrets`: Secret `app-secrets`, mounted read-only at `/run/secrets` with mode 0444.
  - `data`: PVC `data`, mounted twice via subPaths, `storage` at `/app/tmp/storage` and `quarantine` at `/app/tmp/quarantine`.
  - `crontab`: ConfigMap `crontab`, mounted read-only as `/app/crontab` via subPath.

## Relationships
- **`k8s/base/app.yaml`**: the cron pod shares the app's configuration and storage. It reads the same `app-env` ConfigMap and `app-secrets` Secret, and it mounts the same `data` PVC so jobs can sweep the files the app writes (`reap:quarantine`, the exports). Both use the `boilerplate-app` image and the label `boilerplate/stage: app`. Images are not on the volume: they live in the `media` bucket, which `reap:orphaned-images` reaches over S3.
- **`k8s/base/kustomization.yaml`**: includes this file as a resource. The `boilerplate-app` image name is presumably substituted there. The `crontab` ConfigMap it mounts is not defined in this file, and neither are `app-env`, `edge-env`, `app-secrets` and `data`, so these must come from elsewhere in the base.

## Notes
- The crontab is generated from the job declarations: `npm run regenerate` writes `k8s/base/crontab`.
- The probe is an `exec` probe because supercronic listens only on loopback, which the kubelet's HTTP probe cannot reach. The image has no curl, so `node -e fetch` is used, as in compose.
- The command line is meant to match `compose.production.yaml`'s `cron` service.
- A 1Gi memory limit was OOMKilled within minutes on the rig, which is why the limit is 4Gi.
- Jobs lease, so duplicate schedulers would not corrupt anything, but the file keeps a single copy to avoid races.
