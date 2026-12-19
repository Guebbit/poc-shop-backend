---
source: k8s/base/cache.yaml
source_sha256: 251bf33217e7f2c14a2cd7651fc09e56931a0222410c2823e6875a0cadfe95ec
context_sha256: 69905b862eb7d28af1a67ed48460b21b9f1c3aaac936017ee2f6a628646da869
generated_at: 2026-12-19T10:31:03.387211+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/cache.yaml

## Purpose
Defines the in-cluster Redis used for the cache, rate-limit counters, and idempotency/session claims. It consists of a single-replica `Deployment` and a `ClusterIP` `Service`, both named `cache`. Redis is configured with no eviction and no persistence, so a restart empties it, which the app tolerates (per the header comment).

## Key elements
- **Deployment `cache`**
  - `replicas: 1` with `strategy: Recreate`, so the old pod stops before the new one starts.
  - Container `redis` uses `docker.io/library/redis:8.10.3-alpine`, pinned by digest.
  - Args: `--maxmemory-policy noeviction`, `--save ""`, `--appendonly no`.
  - Port `6379`, named `redis`.
  - Resources: requests of 50m CPU and 64Mi memory, and a 256Mi memory limit with no CPU limit.
  - `readinessProbe` runs `redis-cli ping` every 5s.
  - `/data` is mounted from an `emptyDir` volume.
- **Hardening**
  - Pod level: `automountServiceAccountToken: false`, `runAsNonRoot`, uid/gid 999 (the image's `redis` user), and the `RuntimeDefault` seccomp profile.
  - Container level: `readOnlyRootFilesystem`, `allowPrivilegeEscalation: false`, and all capabilities dropped.
- **Service `cache`**: `ClusterIP` on port 6379 that targets the named port `redis`. It selects pods by the `app.kubernetes.io/name: cache` label.

## Relationships
- `k8s/base/kustomization.yaml` is the Kustomize base that includes this manifest.
- `k8s/base/networkpolicy.yaml` is the neighboring policy file. Its rules presumably select the pod labels and port 6379 used here, but the policy's contents aren't visible from this file.
- `compose.production.yaml` is the Compose counterpart. The header comment says it runs a second Redis instance, also with `noeviction`, for the same reason.

## Notes
- `noeviction` is deliberate. Evicting a counter or a single-use claim would break rate limiting and idempotency. When memory is full, Redis rejects writes instead of dropping keys.
- The 256Mi memory limit is a hard cap, and nothing persists across restarts.
- The `Recreate` strategy and the single replica mean a rollout causes brief downtime and wipes the data.
- The root filesystem is read-only. Redis can write only to the `emptyDir` at `/data`.
