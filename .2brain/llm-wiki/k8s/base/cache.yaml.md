---
source: k8s/base/cache.yaml
source_sha256: 251bf33217e7f2c14a2cd7651fc09e56931a0222410c2823e6875a0cadfe95ec
context_sha256: 53a45e90b21e70db64ead5a9e32f1bb36dbf8adcf682d8cd43675034ca941ca8
generated_at: 2026-12-14T09:58:23.919787+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/cache.yaml

## Purpose
Defines the in-cluster Redis instance used for the cache, rate-limit counters, and idempotency/session claims. It is a single, non-persistent, hardened Redis Deployment plus a ClusterIP Service that exposes it to other workloads.

## Key elements
- **Deployment `cache`**: one replica with `Recreate` strategy (the old pod stops before the new one starts). It runs a single `redis` container.
- **Image**: `docker.io/library/redis:8.10.3-alpine`, pinned by sha256 digest.
- **Redis args**: `--maxmemory-policy noeviction`, `--save ""`, `--appendonly no`. Nothing is evicted and nothing is persisted.
- **Resources**: requests of 50m CPU and 64Mi memory; limit of 256Mi memory (no CPU limit).
- **Security hardening**:
  - Pod level: `runAsNonRoot`, uid/gid 999 (the image's `redis` user), `RuntimeDefault` seccomp, and `automountServiceAccountToken: false`.
  - Container level: read-only root filesystem, no privilege escalation, all capabilities dropped.
- **Readiness probe**: exec `redis-cli ping` every 5s.
- **Volume `data`**: an `emptyDir` mounted at `/data`. It gives the read-only root filesystem a writable path, and its contents are lost on pod restart.
- **Service `cache`**: ClusterIP on port 6379, named `redis`, selecting pods by the `app.kubernetes.io/name: cache` label and targeting the container's `redis` port.

## Relationships
- **`kustomization.yaml`**: lists this file as one of the base resources so it is included in the rendered manifests.
- **`app.yaml`**: the application is the consumer of this Redis, reaching it through the `cache` Service. The app tolerates the cache being emptied on restart.
- **`networkpolicy.yaml`**: NetworkPolicies can select the cache pods by their labels and govern which workloads may reach port 6379. The exact rules are defined in that file.

## Notes
- `noeviction` is deliberate. Counters and single-use claims must never be evicted. Once `maxmemory` is reached, Redis rejects writes instead of dropping keys.
- The 256Mi container limit is a hard memory ceiling. The `maxmemory` setting is not set in the args.
- A restart empties all data. The header comment says the app tolerates this.
- Only one replica runs, so there is no redundancy. A pod restart or rollout means a brief cache outage.
- The header comment says `compose.production.yaml` runs a second instance for the same reason.
