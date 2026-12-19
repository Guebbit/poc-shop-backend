---
source: k8s/overlays/kind/kustomization.yaml
source_sha256: 87206eb085e306b2915e2522c433e4b9a99dada0081255e2b0bad07d63bd1c84
context_sha256: 029fa6b18577cd839b720227076c2bde4746aeeffc96364f2595f1abcd6c559c
generated_at: 2026-12-19T10:33:35.455396+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/overlays/kind/kustomization.yaml

## Purpose
Kustomize overlay for the local kind test cluster. It combines the `base` manifests, the shared gateway component, and Envoy Gateway as the Gateway API controller. It is not meant for a real cluster: it has no TLS, uses a NodePort, and runs a throwaway Mongo.

## Key elements
- `namespace: boilerplate`: puts all resources in the `boilerplate` namespace.
- `resources`: `../../base`, plus the local `gatewayclass.yaml`, `envoyproxy.yaml` and `backend-traffic-policy.yaml`.
- `components`: `../../components/gateway`.
- Gateway patch: replaces `/spec/gatewayClassName` on the `app` Gateway with `eg`, because the component's Gateway names no class.
- NetworkPolicy patches: for `allow-gateway` and `allow-gateway-media`, replace `/spec/ingress/0/from/0`. The new source is pods in the `envoy-gateway-system` namespace labelled `gateway.envoyproxy.io/owning-gateway-name: app` and `gateway.envoyproxy.io/owning-gateway-namespace: boilerplate`.
- Worker patches: set `/spec/replicas` to `0` on the `worker` and `worker-heavy` Deployments.

## Relationships
- `k8s/base/kustomization.yaml` is pulled in through `../../base`. The `worker.yaml` and `worker-heavy.yaml` Deployments in the base are the targets of the replica patches.
- `k8s/components/gateway/kustomization.yaml` is applied as a component. Its `gateway.yaml` (the `app` Gateway) and `networkpolicy.yaml` (`allow-gateway`, `allow-gateway-media`) are the objects the patches modify.
- `gatewayclass.yaml`, `envoyproxy.yaml` and `backend-traffic-policy.yaml` in this directory are listed as resources. The patched class name `eg` is Envoy Gateway's class.
- `k8s/rig.sh` installs the Envoy Gateway CRDs and controller first. The file's header says it uses a pinned release checked against a sha256.

## Notes
- Envoy Gateway must be installed before this overlay is applied.
- The worker replicas are 0 because the rig has no broker: `base/app.env` sets no `NODE_RABBITMQ_URL`, so the app runs jobs in its own process. This saves about 0.5 GB on the single node. A cluster with a broker keeps the base's one copy.
- The two NetworkPolicy patches carry the same `from` value. Any change to the proxy's namespace or labels has to be made in both.
