---
source: k8s/overlays/kind/kind-cluster.yaml
source_sha256: 159ebf85168207db0f8bb0029d43f2cbff8172dc4cdc24a284bf118ed2b70722
context_sha256: e40ba58cfc3618204c452c789e10c81b6e7b10d3086322bc43ed2c07dcc5954d
generated_at: 2026-12-14T10:00:52.819555+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/overlays/kind/kind-cluster.yaml

## Purpose
Configuration for the single-node kind cluster used for local development. It is not a Kustomize resource. It is read directly by `kind create cluster --config`.

## Key elements
- `kind: Cluster` / `apiVersion: kind.x-k8s.io/v1alpha4`: kind cluster config, named `boilerplate-rig`.
- One `control-plane` node, with no separate workers.
- `image`: `kindest/node:v1.35.8`, pinned with its sha256 digest. kind's default node image changes with each kind release, and `kubectl` tolerates only one minor version of skew.
- `extraPortMappings`: maps container port `30080` to host port `3072`, TCP, bound to the host's loopback address only. This keeps the port off other host interfaces.

## Relationships
- `k8s/overlays/kind/envoyproxy.yaml`: container port `30080` is Envoy's NodePort, defined there. This mapping makes Envoy reachable from the host's loopback on port `3072`. The NodePort value must stay in sync between the two files.

## Notes
- The file's header comment says `k8s/rig.sh` creates the cluster from this file and swaps the host port when `K8S_RIG_PORT` is set. The value `3072` in this file is only the default.
- To upgrade Kubernetes, take a new image tag and digest from the kind release notes (https://github.com/kubernetes-sigs/kind/releases). Update the tag and digest together.
