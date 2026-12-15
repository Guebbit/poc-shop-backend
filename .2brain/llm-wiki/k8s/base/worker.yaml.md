---
source: k8s/base/worker.yaml
source_sha256: 21e92865347c55d8efc89ba402c4727dcdf378186780ce1ede2f9e3a1f9816a5
context_sha256: cc5464e37119c204bfd38d7cfdfedba1f0b32aac8f86e3ae2371fd6139b1a87d
generated_at: 2026-12-14T10:00:09.363310+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/worker.yaml

## Purpose
Kustomize base manifest for the `worker` queue consumers: a Deployment plus a ClusterIP Service. It runs the same image as `app` (`boilerplate-app`) with a different entry point (`src/worker.ts`) to process jobs that `app` publishes (emails, image digests, webhook deliveries). It mirrors Compose's `worker` service.

## Key elements
- **Deployment `worker`**
  - 1 replica by default. Extra copies consume the same queues without coordination, so scale with `kubectl scale deployment worker --replicas=N`.
  - `RollingUpdate` with `maxSurge: 1` and `maxUnavailable: 0`.
  - Container `args` are `node --import tsx src/worker.ts`. It uses `args` rather than `command` so the image's ENTRYPOINT (dumb-init, PID 1) is kept and SIGTERM still reaches Node.
  - `envFrom` the ConfigMaps `app-env` and `edge-env`. It also sets `NODE_SERVICE_NAME=api-worker`.
  - Resources: requests of 50m CPU and 640Mi memory, and a 1Gi memory limit. There is no CPU limit.
  - Hardening: pod-level `runAsNonRoot`, uid/gid/fsGroup 1000, `seccompProfile: RuntimeDefault`, and `automountServiceAccountToken: false`. The container has `readOnlyRootFilesystem`, no privilege escalation, and all capabilities dropped.
  - Port `metrics` (3010, `NODE_WORKER_PORT`). The startup probe and liveness probe both hit `GET /livez`.
  - Volumes: an `emptyDir` at `/tmp` (64Mi), the `app-secrets` Secret at `/run/secrets` (read-only, mode 0444), and the PVC `data` mounted via subPaths at `/app/tmp/storage` and `/app/tmp/quarantine`.
- **Service `worker`**: a ClusterIP Service on port 3010 targeting the `metrics` port, so a scraper can reach the worker.

## Relationships
- **`app.yaml`**: the worker uses the same image, the same `app-env` ConfigMap, `app-secrets`, and the `data` PVC with the same paths. Its memory sizing refers to the ~560 MB footprint noted in `app.yaml`.
- **`kustomization.yaml`**: this is the base resource list that includes this manifest. The `app-env`, `edge-env`, `app-secrets`, and `data` objects the worker references are not defined here.
- **`worker-heavy.yaml`**: a sibling worker manifest in the same base. This file does not reference it directly.

## Notes
- Without `NODE_RABBITMQ_URL` (the default in `app.env`), the app runs jobs in-process. This pod then boots, consumes nothing, and stays healthy. A cluster with a broker must set `NODE_RABBITMQ_URL` and its password file in `app.env`.
- Shutdown order is SIGTERM, then consumers cancel, then a lame-duck delay (`NODE_SHUTDOWN_DELAY_MS`, 5 s), then a job budget of about 3 s (20% of `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`). A job still running after that is redelivered. `terminationGracePeriodSeconds: 30` must stay above delay plus budget. Otherwise the kubelet SIGKILLs a job about to ack, and an email is sent twice on every deploy.
- Liveness only checks that the process answers, never a dependency.
- The heap cap comes from `NODE_OPTIONS` in `app.env`. There is no CPU limit because a throttled event loop looks like a hang.
- The alert counters `queue_jobs_dead_lettered_total` and `webhook_delivery_attempts_total` move only in the worker. A scrape must hit `/observability/metrics` with the `metrics_token` bearer token. The default-deny NetworkPolicy blocks scrapers until an allow rule is added for them.
