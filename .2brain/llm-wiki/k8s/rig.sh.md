---
source: k8s/rig.sh
source_sha256: 98c7a0741553563751c27b220a8c72ea4791e6e0e6f65ecab2e948b148ec00d5
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:01:35.038577+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/rig.sh

## Purpose
A Bash driver that builds the app image, stands up a single-node `kind` cluster with Envoy Gateway, and deploys the app into it, so a real Kubernetes rolling restart can be exercised locally or in CI. It exposes four subcommands: `up`, `drill`, `down` and `run`. The cluster uses its own kubeconfig under `tmp/k8s-rig` and never touches the user's default kubeconfig.

## Key elements
- **Config variables**: `ENGINE` (`CONTAINER_ENGINE`, `podman` by default or `docker`), `CLUSTER=boilerplate-rig`, `CONTEXT`, `NAMESPACE=boilerplate`, `IMAGE`, `PORT` (`K8S_RIG_PORT`, default 3072), `STATE=tmp/k8s-rig`, `KUBECONFIG_FILE`. `KIND_EXPERIMENTAL_PROVIDER` is exported from `ENGINE`.
- **Pinned Envoy Gateway**: `EG_VERSION`, `EG_SHA256`, `EG_URL`. The install manifest is downloaded and checked against the hash, never vendored.
- **Helpers**:
  - `step` prints a heading.
  - `die` prints `K8S RIG FAILED: …` and exits.
  - `k` runs kubectl against the rig's kubeconfig and context only.
  - `diagnose` prints pod and job state and logs of pods that are not Running or Completed.
  - `checked` runs a command and calls `diagnose` before failing.
  - `need_tools` checks that `kind`, `kubectl`, the engine, `openssl`, `curl`, `sha256sum` and `npx` are installed.
- **`load_image`**: builds the `runtime` target of `docker/Dockerfile`. Docker uses `kind load docker-image`. Podman uses `podman save` and `kind load image-archive`.
- **`create_cluster`**: copies the kind cluster config from `k8s/overlays/kind/kind-cluster.yaml` with the host port substituted by `sed`, then runs `kind create cluster`.
- **`install_gateway_controller`**: downloads, verifies and server-side applies Envoy Gateway, then waits for its CRDs and controller.
- **`create_secrets_and_edge`**: applies the base namespace manifest and creates `app-secrets` (random hex values, plus empty optional integration secrets), `media-secrets`, and an `edge-env` ConfigMap with the URL and CORS settings.
- **`deploy`**: applies the `k8s/overlays/kind` kustomization in two stages by the `boilerplate/stage` label. The data tier comes first, then the `mongo-init` and `setup` Jobs, then the app and cron, with rollout waits.
- **`wait_for_edge`**: waits for Envoy's proxy Deployment, then for `GET /readyz` to return 200 through `127.0.0.1:$PORT`.
- **`preflight`**: checks the tools, that the cluster does not already exist, and that the port is free.
- **`provision`**: runs the build and deploy steps in order, after `preflight`.
- **Subcommands**:
  - `up` runs `preflight` then `provision`.
  - `drill` runs the TypeScript drill script via `npx tsx` with `RIG_KUBECONFIG`, `RIG_CONTEXT`, `RIG_NAMESPACE` and `RIG_PORT` set.
  - `down` deletes the kind cluster, force-removes the control-plane container and removes `tmp/k8s-rig`.
  - `run` does `preflight`, sets traps, then `provision` and `drill`.

## Relationships
No graph neighbors are listed, so no dependency-graph relationships are recorded. The script is a standalone entry point and invokes the Dockerfile, kustomize overlay and drill script by path at runtime.

## Notes
- `run` calls `preflight` before arming its `EXIT` trap, so a cluster someone left up to inspect is never deleted. After that, `down` runs on any exit. `INT` and `TERM` are turned into `exit 130` so the trap fires once.
- A bare `up` that fails leaves the cluster in place. Run `down` to remove it. `down` is safe to run twice.
- `wait_for_edge` deliberately does not wait on the Gateway's `Programmed` condition. That condition needs a load balancer address, which rootless kind lacks.
- The `sed` substitution assumes the kind cluster config contains `hostPort: 3072`.
- Secrets are random per run and exist only in the cluster. Empty optional secrets are treated as unset.
- Bumping Envoy Gateway means changing both `EG_VERSION` and `EG_SHA256`. A hash mismatch deletes the cached manifest and fails.
- `CONTAINER_ENGINE` must be `podman` or `docker`. Anything else is rejected.
- The script `cd`s to the repo root, so it can be run from any directory.
