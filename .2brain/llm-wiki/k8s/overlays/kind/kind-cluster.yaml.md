---
source: k8s/overlays/kind/kind-cluster.yaml
source_sha256: 159ebf85168207db0f8bb0029d43f2cbff8172dc4cdc24a284bf118ed2b70722
context_sha256: 19426af956871d8205903e258f9517716634a2c334247c0d1cdd9cc5f4908292
generated_at: 2026-12-19T10:33:29.448411+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/overlays/kind/kind-cluster.yaml

## Purpose
Configuration for the one-node local kind cluster that `k8s/rig.sh` creates. It is not a Kustomize resource. It is read directly by `kind create cluster --config`, even though it sits in the `kind` overlay directory.

## Key elements
- **`kind: Cluster` / `kind.x-k8s.io/v1alpha4`**: kind cluster config, with the cluster named `boilerplate-rig`.
- **Single `control-plane` node**: the only node in the cluster.
- **`image`**: `kindest/node:v1.35.8`, pinned by sha256 digest. The pin stops kind's default node image from changing with each kind release, because kubectl tolerates only one minor version of skew.
- **`extraPortMappings`**: maps container port `30080` (Envoy's NodePort) to host port `3072`. It binds to `127.0.0.1` only, over TCP.

## Relationships
- **`k8s/overlays/kind/envoyproxy.yaml`**: the `30080` container port is Envoy's NodePort as defined there. The two values need to stay in sync for traffic to reach Envoy.
- **`k8s/rig.sh`**: creates the cluster from this file. It swaps the host port (`3072`) when `K8S_RIG_PORT` is set.

## Notes
- Exposing only on `127.0.0.1` keeps the ingress off external network interfaces.
- To upgrade Kubernetes, change the node image tag and digest together. The kind release notes list the matching images.
