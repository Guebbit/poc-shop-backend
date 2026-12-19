---
source: k8s/rig.sh
source_sha256: 98c7a0741553563751c27b220a8c72ea4791e6e0e6f65ecab2e948b148ec00d5
context_sha256: 3b40e3d01ec95877dcc279098747bad05fe81cbb8e1a904cac28369b355ac7c6
generated_at: 2026-12-19T10:33:55.065854+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/rig.sh

## Purpose
A Bash driver that builds the app image, creates a local kind (Kubernetes-in-a-container) cluster, installs the Envoy Gateway controller, and deploys the app. It then runs a drill (rolling restart under traffic, drain of a held stream, a frame across pods, network-policy checks) so a real rolling restart can be watched on a developer machine or CI. It is invoked directly or via `npm run k8s:rig -- <cmd>`.

## Key elements
- **Subcommands** (dispatched by the final `case`):
  - `up`: `preflight`, then `provision`.
  - `drill`: runs `npx tsx k8s/drill.ts` with `RIG_KUBECONFIG`, `RIG_CONTEXT`, `RIG_NAMESPACE` and `RIG_PORT` set.
  - `down`: deletes the cluster, removes the control-plane container, and removes `tmp/k8s-rig`.
  - `run`: `preflight`, arms `trap down EXIT`, then `provision` and `drill`.
- **Config**: `CONTAINER_ENGINE` (`podman` by default, or `docker`), `K8S_RIG_PORT` (default `3072`), cluster `boilerplate-rig`, context `kind-boilerplate-rig`, namespace `boilerplate`, image `localhost/boilerplate-app:rig`. State lives in `tmp/k8s-rig`.
- **Envoy Gateway pin**: `EG_VERSION`, `EG_SHA256` and `EG_URL`. The release's install manifest is downloaded, cached in the state dir, and checked with `sha256sum`. A mismatch deletes the file and fails.
- **Helpers**:
  - `step` and `die` print headings and fatal errors.
  - `k` runs kubectl with the rig's own kubeconfig and context.
  - `diagnose` prints pod and job state and the logs of pods that are not Running or Completed.
  - `checked` runs a command and calls `diagnose` before failing.
  - `need_tools` checks that the required binaries exist.
- **Provisioning steps**:
  - `create_cluster` rewrites the host port in the kind config and runs `kind create cluster`.
  - `load_image` builds the `runtime` target of `docker/Dockerfile`. It loads the image via `kind load docker-image` on Docker, or via `podman save` and `kind load image-archive` on Podman.
  - `install_gateway_controller` applies the pinned manifest server-side and waits for the CRDs and the controller.
  - `create_secrets_and_edge` creates the namespace, `app-secrets` (random `openssl rand -hex 32` values), `media-secrets`, and an `edge-env` ConfigMap holding the localhost URLs.
  - `deploy` applies the kustomization in two stages, then waits for rollouts.
  - `wait_for_edge` waits for Envoy's proxy Deployment, then polls `/readyz` through `127.0.0.1:$PORT` until it returns 200.
- **Checks**: `preflight` fails if the tools are missing, the cluster already exists, or the port is in use.

## Relationships
- `k8s/overlays/kind/kind-cluster.yaml`: the kind cluster config. It is copied with `sed` to replace `hostPort: 3072` with `$PORT` and passed to `kind create cluster`.
- `k8s/overlays/kind/kustomization.yaml`: the overlay applied with `kubectl apply -k`.
- `k8s/base/kustomization.yaml`: the `boilerplate/stage` label splits the single kustomization into two applies. `deploy` uses `-l 'boilerplate/stage!=app'` for the data tier and setup, then `-l 'boilerplate/stage=app'` for the app and cron.
- `k8s/base/setup.yaml`: presumably defines the `mongo-init` and `setup` Jobs that `deploy` waits on with `--for=condition=complete`.
- `k8s/.kube-linter.yaml`: no interaction is visible in this script.

## Notes
- Isolation: the cluster has its own kubeconfig (`tmp/k8s-rig/kubeconfig`), and every kubectl call names `--context`, so your default kubeconfig and current context are never touched.
- `KIND_EXPERIMENTAL_PROVIDER` is exported as the engine. Without it, kind on a podman-only host falls back to docker and fails with a misleading error.
- `run` calls `preflight` before arming the trap, so a cluster someone left up is never deleted. `trap 'exit 130' INT TERM` turns signals into an exit, so the EXIT trap fires once. A bare `up` that fails leaves the cluster for inspection.
- `wait_for_edge` deliberately does not wait for the Gateway's `Programmed` condition. That needs a load balancer address, which rootless kind lacks.
- Secrets are random per run and exist only in the cluster. The optional integration secrets are created with empty values, which mean "unset".
- `down` is safe to run twice.
- To upgrade Envoy Gateway, bump both `EG_VERSION` and `EG_SHA256`.
