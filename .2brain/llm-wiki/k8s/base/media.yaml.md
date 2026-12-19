---
source: k8s/base/media.yaml
source_sha256: 923c0bd7941590f35ab36ee2369ac3ea1fab9660f4d61b33ac55d321b65e0eca
context_sha256: 500bb381ba64de1ffe6e80853292e0b0dcabffcbb0a5f65c32028a46851f3b05
generated_at: 2026-12-19T10:31:38.172082+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/media.yaml

## Purpose
Defines the media store: a single-node Garage (S3-compatible) StatefulSet plus a ClusterIP Service. It holds every promoted image so they no longer live on the `data` claim and any number of app replicas can share them. Compose's `media` service is the equivalent (`compose.production.yaml`).

## Key elements
- **StatefulSet `media`** (1 replica, `serviceName: media`): runs the `garage` container (`docker.io/dxflrs/garage:v2.5.0`, pinned by digest) with args `/garage server --single-node --default-bucket`.
  - **First start:** `--default-bucket` creates the `media` bucket and its one key, so no init Job is needed.
  - **Env:**
    - `GARAGE_DEFAULT_BUCKET=media`.
    - `GARAGE_DEFAULT_ACCESS_KEY` is a literal key id, which is not a secret.
    - `GARAGE_DEFAULT_SECRET_KEY` comes from `app-secrets` key `media_secret_key`.
    - `GARAGE_RPC_SECRET` comes from `media-secrets` key `rpc_secret`.
  - **Ports:** `s3` (3900) and `web` (3902).
  - **Resources:** requests of 50m CPU and 128Mi memory, with a 512Mi memory limit.
  - **Readiness probe:** execs `/garage status`, because the image has no shell or curl.
  - **Volumes:**
    - The ConfigMap `garage-config` is mounted read-only at `/etc/garage.toml` via `subPath: garage.toml`.
    - The `data` volume claim template (2Gi, ReadWriteOnce) is mounted at `/var/lib/garage`.
  - **Security:**
    - The pod runs non-root as uid/gid 1000, with `fsGroup` 1000 and the RuntimeDefault seccomp profile.
    - The container has a read-only root filesystem, no privilege escalation, and all capabilities dropped.
    - The service account token is not mounted.
- **Service `media`** (ClusterIP): exposes `s3` 3900 and `web` 3902, mapped to the container's named ports.

## Relationships
- `k8s/base/app.yaml` and `k8s/base/cron.yaml`: the app, the workers and the cron pods write to the S3 port (3900). The access key id is the same one the app's configuration names. The secret key is read from `app-secrets`.
- `k8s/base/setup.yaml`: the `setup` job switches the bucket's website on and carries the fixture images in using `scripts/db/sync-media.ts`.
- `k8s/components/gateway/httproute.yaml`: the Gateway serves `/images/*` from the web port (3902).
- `k8s/base/networkpolicy.yaml` and `k8s/components/gateway/networkpolicy.yaml`: the policies that govern access to these ports.
- `k8s/base/kustomization.yaml`: lists this file as a resource.
- `compose.production.yaml`: the Compose `media` service is the same thing.

## Notes
- Garage reads these two secrets as values only (there is no `_FILE` form), so the manifest references them with `secretKeyRef`. `GARAGE_RPC_SECRET` has its own Secret because only this pod needs it.
- uid 1000 matches the app's `node` uid. The Garage image has no user of its own.
- The bucket website mode is not set here. It is enabled later by `setup`.
- The `garage-config` ConfigMap and the Secrets `app-secrets` and `media-secrets` are referenced but not defined in this file.
