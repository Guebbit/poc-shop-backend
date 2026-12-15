---
source: k8s/base/kustomization.yaml
source_sha256: 04a37109f2cc42193a9048dc33c0ca3efb3b9641cc5b3356232bf2677b80f0bc
context_sha256: ac73c3a4033b95cdffae4fee185a51c9d66ff25dd35c5bf4fcc40ade6f64677c
generated_at: 2026-12-14T09:58:47.279791+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/kustomization.yaml

## Purpose
Kustomize entry point for the app's base Kubernetes manifests. It assembles the app as plain Kubernetes objects (no Gateway API, ingress controller or CRDs), so `kubectl apply -k k8s/base` works on any cluster. It sets the `boilerplate` namespace, generates content-hashed ConfigMaps, and pins the app image.

## Key elements
- `namespace: boilerplate`: applied to all listed resources.
- `resources`: `namespace.yaml`, `networkpolicy.yaml`, `mongo.yaml`, `cache.yaml`, `media.yaml`, `setup.yaml`, `app.yaml`, `cron.yaml`, `worker.yaml`, `worker-heavy.yaml`.
- `configMapGenerator`:
  - `app-env`, generated from the `app.env` env file.
  - `crontab`, generated from the `crontab` file.
  - `garage-config`, generated from `garage.toml`. It holds Garage's configuration and no secret.
- `images`: maps `boilerplate-app` to `localhost/boilerplate-app:rig`, the image a local rig script builds and loads into the kind node.

## Relationships
- Lists every sibling manifest in `k8s/base/` as a resource: `namespace.yaml`, `networkpolicy.yaml`, `mongo.yaml`, `cache.yaml`, `media.yaml`, `setup.yaml`, `app.yaml`, `cron.yaml`, `worker.yaml` and `worker-heavy.yaml`.
- The `boilerplate/stage` label on the objects splits them into the two apply phases, selected with `-l boilerplate/stage!=app` and then `-l boilerplate/stage=app`.
- `k8s/overlays/kind/` is the local test cluster overlay. `k8s/components/gateway/` provides public traffic as a component.
- `k8s/.kube-linter.yaml` is the lint config in the same `k8s/` tree. The file doesn't reference it.

## Notes
- **Prerequisites the deployer must create first:**
  - Secret `app-secrets`: one key per file the app reads from `/run/secrets`.
  - ConfigMap `edge-env`: `NODE_URL`, `NODE_FRONTEND_URL` and `NODE_CORS_ORIGIN`.
- **Apply order matters.**
  - First apply `mongo`, `mongo-init`, `cache`, `media` and `setup`, and wait for `setup` to complete.
  - Then apply `app`, `worker`, `worker-heavy` and `cron`.
  - Applying everything at once boots `app` against a database with no indexes and no tenant row.
  - Compose expresses this with `depends_on: service_completed_successfully`. Kubernetes has no equivalent, so the stage label stands in for it.
- **Hashed ConfigMap names.** Because `app-env` and `crontab` carry a content hash in their names, an edit changes the pod template and rolls the Deployment. A plain ConfigMap edit would not. The same applies to `garage-config`, which rolls `media`.
- **Image override.** On a real cluster, set the image with `kustomize edit set image` instead of using the `rig` tag.
