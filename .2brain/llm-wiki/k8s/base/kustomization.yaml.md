---
source: k8s/base/kustomization.yaml
generated_at: 2026-12-19T10:31:24.444217+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/kustomization.yaml

## Purpose
Kustomize entry point for the app's base Kubernetes manifests. It lets `kubectl apply -k k8s/base` deploy the app as plain objects on any cluster, with no Gateway API, ingress controller or CRD. Public traffic is left to a component (`k8s/components/gateway/`) or the deployer's own Ingress, and the local test cluster is handled by `k8s/overlays/kind/`.

## Key elements
- `namespace: boilerplate`: puts every resource in the `boilerplate` namespace.
- `resources`: lists `namespace.yaml`, `networkpolicy.yaml`, `mongo.yaml`, `cache.yaml`, `media.yaml`, `setup.yaml`, `app.yaml`, `cron.yaml`, `worker.yaml` and `worker-heavy.yaml`.
- `configMapGenerator`:
  - `app-env`, generated from `app.env`.
  - `crontab`, generated from the `crontab` file.
  - `garage-config`, generated from `garage.toml`. It is Garage's configuration and holds no secret.
- `images`: maps the placeholder image `boilerplate-app` to `localhost/boilerplate-app:rig`.

## Relationships
- The ten listed resource files are the manifests it assembles. `mongo`, `cache`, `media` and `setup` are infrastructure and setup objects. `app`, `worker`, `worker-heavy` and `cron` are the app-code workloads.
- `k8s/rig.sh` builds and loads the `localhost/boilerplate-app:rig` image into the kind node. It applies the base in two halves using the `boilerplate/stage` label selectors described below.
- `k8s/overlays/kind/kustomization.yaml` is the local-cluster overlay built on this base.

## Notes
- **Prerequisites:** the deployer must create two things first, because the repo can't hold them:
  - Secret `app-secrets`, with one key per file the app reads from `/run/secrets`. The file's comment points to `secrets.example.txt` as the reference for these keys.
  - ConfigMap `edge-env`, with `NODE_URL`, `NODE_FRONTEND_URL` and `NODE_CORS_ORIGIN`.
- **Apply order matters:**
  - First apply `mongo`, `mongo-init`, `cache`, `media` and `setup`, then wait for `setup` to complete.
  - Then apply `app`, `worker`, `worker-heavy` and `cron`.
  - Compose expresses this with `depends_on: service_completed_successfully`. Here the app-stage objects carry the label `boilerplate/stage: app`, so `-l boilerplate/stage!=app` and `-l boilerplate/stage=app` select the two halves.
  - Applying everything at once boots `app` against a database with no indexes and no tenant row.
- **Content-hashed names:** generated ConfigMap names include a content hash. Editing one changes the name and the pod template, which rolls the Deployment. A plain ConfigMap edit would not. The comment says this applies to `app-env` and `crontab`, and that the hash in `garage-config`'s name rolls `media`.
- **Image override:** on a real cluster, set your own image with `kustomize edit set image`.
