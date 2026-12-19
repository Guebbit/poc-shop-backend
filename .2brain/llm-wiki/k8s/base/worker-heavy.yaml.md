---
source: k8s/base/worker-heavy.yaml
source_sha256: cfd251320cae4aeda0fcaaa51be48341ad1c4eeb7f69610163f137532e85cfd4
context_sha256: ed50a00e035dd250fdd600a77260e1e82bc2abb3e08613b2934ef4af0a8c00f9
generated_at: 2026-12-19T10:32:27.795998+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/worker-heavy.yaml

## Purpose
Kustomize base manifest for the `worker-heavy` queue consumer: a Deployment plus a metrics Service. It handles the CPU- and memory-bound jobs (image digests, whole-account exports), one at a time under a memory cap. This keeps bursts of uploads from starving light jobs such as reset mail, which go to `worker`. It uses the same image and entry point as `worker`. Only `NODE_WORKER_ROLE=heavy` differs.

## Key elements
- **Deployment `worker-heavy`**
  - 1 replica by default. Extra replicas take jobs off the same queues with no coordination, so scale with `kubectl scale`.
  - Rolling update with `maxSurge: 1` and `maxUnavailable: 0`.
  - Container `worker-heavy` uses image `boilerplate-app` and runs `node --import tsx src/worker.ts` via `args`.
  - Env comes from the `app-env` and `edge-env` ConfigMaps. The manifest also sets:
    - `NODE_SERVICE_NAME=api-worker-heavy`
    - `NODE_WORKER_ROLE=heavy`, which takes the heavy channels only (`src/infrastructure/adapters/job-kinds.ts`)
    - `NODE_OPTIONS=--max-old-space-size=640`
  - Resources: requests of 50m CPU and 640Mi memory, and a 1Gi memory limit. There is no CPU limit.
  - Port `metrics` (3010), with `startupProbe` and `livenessProbe` both hitting `GET /livez`. The startup probe allows up to 36 failures at a 5s period.
  - Hardening:
    - `runAsNonRoot` with uid/gid 1000
    - `seccompProfile: RuntimeDefault`
    - read-only root filesystem
    - all capabilities dropped
    - no privilege escalation
    - no service account token
  - Volumes:
    - `tmp`: an `emptyDir` limited to 64Mi, mounted at `/tmp`.
    - `secrets`: the `app-secrets` secret, mounted read-only at `/run/secrets`.
    - `data`: the PVC `data`, mounted with subPaths at `/app/tmp/storage` and `/app/tmp/quarantine`.
- **Service `worker-heavy`**: ClusterIP on port 3010, targeting the `metrics` port. It gives scrapers a stable address.

## Relationships
- `src/worker.ts` is the container entry point.
- `src/infrastructure/runtime/server-lifecycle.ts` implements the shutdown sequence that `terminationGracePeriodSeconds: 30` is sized for.
- `k8s/base/worker.yaml` is the light-job sibling. It has the same image and entry point, but a different role.
- `k8s/base/app.yaml` is the source of the ~560 MB steady-state figure used to size the memory limit. The `data` claim and mount paths are the same as `app`'s, and `app-env` is shared.
- `k8s/base/kustomization.yaml` lists this file as a base resource. `k8s/overlays/kind/kustomization.yaml` builds on that base.
- `docs/operate/health-checks.md` is the reference for the liveness rule: the process answers, and no dependency is checked.
- `docs/operate/deployment-hardening.md#on-kubernetes` covers the default-deny NetworkPolicy, which blocks scrapers until an allow rule exists.

## Notes
- Without `NODE_RABBITMQ_URL` (the default in `app.env`), jobs run in the app's own process. This pod then boots, consumes nothing and stays healthy. A cluster with a broker sets `NODE_RABBITMQ_URL` and its password file in `app.env`.
- Shutdown sequence:
  1. SIGTERM makes consumers cancel at once.
  2. A 5s lame-duck delay (`NODE_SHUTDOWN_DELAY_MS`) follows.
  3. Running jobs then get about 3s (20% of `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`) to finish and ack.
  4. A job still running is redelivered, and the process exits 0.
  
  Keep the grace period above the delay plus that budget. If it is too short, the kubelet SIGKILLs a job that was about to ack, and an email is sent twice on every deploy.
- `args` is used instead of `command` so the image's ENTRYPOINT (dumb-init, PID 1) stays in place and SIGTERM still reaches Node.
- The V8 heap cap (640) is below the container limit because sharp's native buffers sit outside the heap, so the container limit is the one that holds.
- There is no CPU limit because a throttled event loop looks like a hang.
- Two alert counters, `queue_jobs_dead_lettered_total` and `webhook_delivery_attempts_total`, move only in the worker. Scrapers must reach `/observability/metrics` with the `metrics_token` bearer token, the same one the API uses.
