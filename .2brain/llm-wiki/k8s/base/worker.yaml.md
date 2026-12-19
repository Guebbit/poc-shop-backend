---
source: k8s/base/worker.yaml
source_sha256: 21e92865347c55d8efc89ba402c4727dcdf378186780ce1ede2f9e3a1f9816a5
context_sha256: f6da986cd11876d31b620dddf572b9470b1424f878987e2adf53e0648b0d83c6
generated_at: 2026-12-19T10:32:37.794256+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/worker.yaml

## Purpose
Kustomize base manifest for the `worker` queue consumers: a Deployment plus a metrics Service. It uses the same image as `app` but runs `src/worker.ts`, taking jobs the app publishes (emails, image digests, webhook deliveries). It only has work to do when a broker is configured (`NODE_RABBITMQ_URL` in app.env). Without one, the app runs jobs in-process and this pod boots, consumes nothing and stays healthy.

## Key elements
- **Deployment `worker`**
  - 1 replica, scaled manually with `kubectl scale`. Extra copies take jobs from the same queues with no coordination.
  - `RollingUpdate` with `maxSurge: 1` and `maxUnavailable: 0`, so the queue is never left unattended during a rollout.
  - `args: [node, --import, tsx, src/worker.ts]` replaces only the CMD. The image's ENTRYPOINT (dumb-init, PID 1) is kept so SIGTERM reaches Node.
  - `envFrom` loads the `app-env` and `edge-env` ConfigMaps. `NODE_SERVICE_NAME=api-worker` is set explicitly.
  - Resources: requests of 50m CPU and 640Mi memory, and a 1Gi memory limit. There is no CPU limit, because a throttled event loop looks like a hang.
  - Hardened security context: non-root (uid/gid 1000), `RuntimeDefault` seccomp, read-only root filesystem, no privilege escalation, all capabilities dropped, no service account token mounted.
  - Port `metrics` (3010, `NODE_WORKER_PORT`). `startupProbe` (up to 36 failures at a 5 s period) and `livenessProbe` (30 s period) both use `GET /livez`.
  - Volumes: `tmp` (emptyDir, 64Mi), `secrets` (secret `app-secrets` mounted read-only at `/run/secrets`), and PVC `data` mounted via subPaths at `/app/tmp/storage` and `/app/tmp/quarantine`.
- **Service `worker`**: ClusterIP on port 3010 targeting the `metrics` port, for scrapers.

## Relationships
- `k8s/base/app.yaml`: the worker reuses its image, ConfigMaps, secrets, PVC claim and mount paths, and its memory footprint (~560 MB steady).
- `k8s/base/kustomization.yaml`: the base kustomization that includes this file. `k8s/overlays/kind/kustomization.yaml` is an overlay that builds on the base. This file's content doesn't show how either one uses it.
- `src/worker.ts`: the entry point the container runs.
- `src/infrastructure/runtime/server-lifecycle.ts`: implements the shutdown sequence that `terminationGracePeriodSeconds` is sized for.
- `docs/operate/health-checks.md`: the reference for the rule that liveness means "the process answers", never a dependency check.
- `docs/operate/deployment-hardening.md#on-kubernetes`: explains that the default-deny NetworkPolicy blocks the scraper until it has its own allow rule.
- `k8s/base/worker-heavy.yaml`: a sibling worker manifest. This file doesn't say how it differs.

## Notes
- **Shutdown timing:** on SIGTERM the consumers cancel at once. A lame-duck delay follows (`NODE_SHUTDOWN_DELAY_MS`, 5 s). Running jobs then get about 3 s (20% of `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`) to finish and ack, and any job still running is redelivered. `terminationGracePeriodSeconds: 30` must stay above the delay plus that budget. Otherwise the kubelet SIGKILLs a job about to ack, and an email is sent twice on every deploy.
- **Metrics:** the scrape path is `/observability/metrics`, with a bearer token from the `metrics_token` secret, the same as the API's. The counters `queue_jobs_dead_lettered_total` and `webhook_delivery_attempts_total` move only in the worker, so the scrape must reach this Service.
- **Heap cap:** it comes from `NODE_OPTIONS` in app.env, not from this file.
