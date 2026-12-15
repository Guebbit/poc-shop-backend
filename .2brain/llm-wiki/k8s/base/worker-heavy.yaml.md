---
source: k8s/base/worker-heavy.yaml
source_sha256: cfd251320cae4aeda0fcaaa51be48341ad1c4eeb7f69610163f137532e85cfd4
context_sha256: 7438f0f16dd881f34b5cdc05b18976c6273e466bc4e08ca7066409b9588b6fb7
generated_at: 2026-12-14T10:00:00.273219+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/worker-heavy.yaml

## Purpose
Kubernetes manifest (a Deployment plus a metrics Service) for the `worker-heavy` queue consumer. It handles the CPU- and memory-bound jobs, such as image digests and whole-account exports. It runs one job at a time under a memory cap. This keeps bursts of uploads from starving light jobs like reset mails, which go to `worker`. It uses the same image and entry point as `worker`. `NODE_WORKER_ROLE=heavy` is the only behavioral difference.

## Key elements
- **Deployment `worker-heavy`**
  - `replicas: 1`.
  - Rolling update with `maxSurge: 1` and `maxUnavailable: 0`.
  - Scale manually with `kubectl scale deployment worker-heavy --replicas=N`.
  - Extra replicas consume the same queues without coordination.
- **Container `worker-heavy`**
  - Image `boilerplate-app`, with `args: [node, --import, tsx, src/worker.ts]`.
  - Env comes from the `app-env` and `edge-env` ConfigMaps via `envFrom`.
  - `NODE_SERVICE_NAME=api-worker-heavy`.
  - `NODE_WORKER_ROLE=heavy`, which selects the heavy channels (`src/infrastructure/adapters/job-kinds.ts`).
  - `NODE_OPTIONS=--max-old-space-size=640`.
- **Resources**
  - Requests: `cpu: 50m`, `memory: 640Mi`.
  - Limit: `memory: 1Gi`. There is deliberately no CPU limit.
- **Probes and port**
  - Port `metrics` (3010) serves `/livez` and the Prometheus scrape at `/observability/metrics`.
  - `startupProbe`: every 5 s, up to 36 failures.
  - `livenessProbe`: every 30 s, 3 failures.
- **Security**
  - Pod: non-root (uid/gid/fsGroup 1000), `RuntimeDefault` seccomp, no service account token.
  - Container: read-only root filesystem, no privilege escalation, all capabilities dropped.
- **Volumes**
  - `tmp`: emptyDir, 64Mi.
  - `secrets`: Secret `app-secrets`, mounted read-only at `/run/secrets`, mode 0444.
  - `data`: PVC `data`, with subPaths `storage` and `quarantine` mounted at `/app/tmp/storage` and `/app/tmp/quarantine`. These are the same claim and paths as `app`.
- **Service `worker-heavy`**: ClusterIP on port 3010 targeting the `metrics` port, for scrapers.

## Relationships
- `k8s/base/kustomization.yaml` presumably lists this file as a resource. The file itself does not show this.
- `k8s/base/worker.yaml` is the light-job counterpart. It uses the same image and entry point and takes the light and external jobs (mail, webhook deliveries). Both read the `app-env` and `edge-env` ConfigMaps.

## Notes
- **Broker required for real work:** without `NODE_RABBITMQ_URL` in `app.env` (the rig default), the app runs jobs in-process. The pod still boots, consumes nothing and stays healthy. A cluster with a broker sets `NODE_RABBITMQ_URL` and its password file in `app.env`.
- **Shutdown timing:** on SIGTERM, consumers cancel, then there is a 5 s lame-duck delay (`NODE_SHUTDOWN_DELAY_MS`). Running jobs then get about 3 s (20 % of `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`) to ack, and unfinished jobs are redelivered. `terminationGracePeriodSeconds: 30` must stay above delay plus budget. Otherwise a SIGKILL can cause duplicate effects, such as an email sent twice (see `src/infrastructure/runtime/server-lifecycle.ts`).
- **`args`, not `command`:** `command` would replace the image's ENTRYPOINT (dumb-init, PID 1), and SIGTERM would stop reaching Node.
- **Memory:** the V8 heap cap (640 MB) sits below the 1Gi container limit because sharp's native buffers live outside the heap. The file notes the same module graph as the app uses ~560 MB steady.
- **Liveness:** it only checks that the process answers, never a dependency.
- **Metrics:**
  - The scrape needs a bearer token (the `metrics_token` secret, as for the API).
  - Alert counters `queue_jobs_dead_lettered_total` and `webhook_delivery_attempts_total` only move in the worker.
  - The default-deny NetworkPolicy blocks scrapers until an allow rule exists (`docs/operate/deployment-hardening.md#on-kubernetes`).
