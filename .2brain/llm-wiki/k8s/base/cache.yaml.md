---
source: k8s/base/cache.yaml
source_sha256: 251bf33217e7f2c14a2cd7651fc09e56931a0222410c2823e6875a0cadfe95ec
context_sha256: 53a45e90b21e70db64ead5a9e32f1bb36dbf8adcf682d8cd43675034ca941ca8
<<<<<<< HEAD
generated_at: 2026-12-14T09:58:23.919787+00:00
=======
generated_at: 2026-12-19T05:59:32.353763+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# k8s/base/cache.yaml

## Purpose
<<<<<<< HEAD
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
=======
Defines the in-cluster Redis used for the cache, rate-limit counters, and idempotency/session claims. It is a single, non-persistent instance, made up of a `Deployment` and a `ClusterIP` `Service`, both named `cache`.

## Key elements
- **Deployment `cache`**: 1 replica with `Recreate` strategy, so the old pod stops before the new one starts. It runs the pinned (tag plus digest) `redis:8.10.3-alpine` image in a container named `redis`.
- **Redis args**: `--maxmemory-policy noeviction`, `--save ""` and `--appendonly no`.
  - `noeviction` is deliberate: counters and single-use claims must never be evicted.
  - Nothing is persisted, so a restart empties the data, which the app tolerates.
- **Security hardening**:
  - Pod level: runs as non-root uid/gid 999 (the image's `redis` user), with the `RuntimeDefault` seccomp profile, and the service account token is not mounted.
  - Container level: read-only root filesystem, no privilege escalation, and all capabilities dropped.
- **Resources**: requests are 50m CPU and 64Mi memory. The memory limit is 256Mi, and no CPU limit is set.
- **Readiness probe**: exec `redis-cli ping` every 5s.
- **Volume `data`**: an `emptyDir` mounted at `/data`. It is the only writable path because the root filesystem is read-only.
- **Service `cache`**: `ClusterIP` on port 6379, named `redis`. It selects pods by the label `app.kubernetes.io/name: cache` and targets the container port by name.

## Relationships
- **`k8s/base/kustomization.yaml`**: this file is presumably listed there as a resource so it gets built into the base.
- **`k8s/base/app.yaml`**: the app is the consumer. It would reach Redis through the `cache` Service on port 6379.
- **`k8s/base/networkpolicy.yaml`**: network policies would select the cache pod by its labels and port 6379 to control who can connect.

I can't see those three files here. The interactions above are inferred from the labels and Service name in this file, not confirmed.

## Notes
- The header comment says `compose.production.yaml` runs a second Redis instance, with `noeviction` for the same reason.
- Because Redis has no persistence, `replicas: 1` and `Recreate` mean every rollout or restart wipes the cache, rate-limit counters, and claims.
- With `noeviction` and a 256Mi memory limit, a full Redis rejects writes once it reaches `maxmemory`. The args don't set `--maxmemory`, so the container limit is the effective ceiling.
>>>>>>> core
