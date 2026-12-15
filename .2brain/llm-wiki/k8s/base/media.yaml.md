---
source: k8s/base/media.yaml
source_sha256: 923c0bd7941590f35ab36ee2369ac3ea1fab9660f4d61b33ac55d321b65e0eca
context_sha256: 94584e1b1442fac250ca3e81f8525b3146a7d55038dcfe892cfe87b06211d622
generated_at: 2026-12-14T09:59:01.939862+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/media.yaml

## Purpose
Defines the in-cluster media store: a single-node Garage (S3-compatible) instance that holds every promoted image. The app, workers and cron pods write to it over S3, and the Gateway serves `/images/*` from its web endpoint. This keeps images off the shared `data` claim so any number of app replicas can share them. It mirrors Compose's `media` service (`compose.production.yaml`).

## Key elements
- **StatefulSet `media`** (1 replica, `serviceName: media`): runs the `garage` container, pinned by tag and digest (`docker.io/dxflrs/garage:v2.5.0@sha256:...`).
  - Args `/garage server --single-node --default-bucket` create the cluster layout, the `media` bucket and its single key on first start, so there is no init Job.
  - Env: `GARAGE_DEFAULT_BUCKET=media`; `GARAGE_DEFAULT_ACCESS_KEY` is a plain value (the key id is not a secret); `GARAGE_DEFAULT_SECRET_KEY` comes from Secret `app-secrets` key `media_secret_key`; `GARAGE_RPC_SECRET` comes from Secret `media-secrets` key `rpc_secret`.
  - Ports: `s3` 3900, `web` 3902.
  - Resources: requests 50m CPU / 128Mi memory; memory limit 512Mi.
  - Readiness probe: `exec /garage status` (the image has no shell or curl).
  - Mounts: ConfigMap `garage-config` as `/etc/garage.toml` (subPath `garage.toml`, read-only) and the `data` volume at `/var/lib/garage`.
  - `volumeClaimTemplates`: `data`, ReadWriteOnce, 2Gi.
- **Service `media`** (ClusterIP): exposes `s3` (3900) for writes and `web` (3902) for the Gateway, targeting the named container ports.

## Relationships
- `k8s/base/kustomization.yaml` presumably lists this file as a base resource. Neither it nor the `garage-config`, `app-secrets` and `media-secrets` objects are defined here, so those must be supplied elsewhere.
- `k8s/base/app.yaml`: the app (and its workers and cron pods) write to this Service on port 3900, using the same access key id set here.
- `k8s/base/setup.yaml`: the `setup` step turns on the bucket's website mode and loads the fixture images into the bucket.
- `k8s/components/gateway/httproute.yaml`: the Gateway reads `/images/*` from the Service's `web` port (3902).
- `k8s/base/networkpolicy.yaml`: policies govern traffic to these ports. This file does not define them.

## Notes
- The pod runs as non-root uid/gid 1000 with `fsGroup` 1000, matching the app's `node` uid. The container has a read-only root filesystem, drops all capabilities, and disallows privilege escalation. The service account token is not mounted.
- Garage reads these secrets only as values (no `_FILE` form), so they are injected via `secretKeyRef`. The manifest names the keys and never holds the values.
- The RPC secret has its own Secret (`media-secrets`) because only this pod needs it. The S3 secret key is shared through `app-secrets`.
- Storage is a single ReadWriteOnce 2Gi claim on one replica, so this store is not horizontally scalable.
