---
source: k8s/overlays/kind/kustomization.yaml
source_sha256: a1b6de01358dd973b6b24fb3f5e33cb330b2961e7e50fc59001d1e4f18c2cca9
context_sha256: 8f646505b6225238ca05c662c9b6a85266b4785f632795b0ea9551d9dc4fab6a
generated_at: 2026-12-14T10:00:59.233071+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/overlays/kind/kustomization.yaml

## Purpose
Kustomize overlay for the local kind test cluster. It combines `base`, the gateway component, and Envoy Gateway as the Gateway API controller, then patches the result for that setup. It is not meant for a real cluster: it has no TLS, uses a NodePort and a throwaway Mongo. Envoy Gateway's CRDs and controller must be installed first, which `k8s/rig.sh` does with a pinned, sha256-checked release.

## Key elements
- `namespace: boilerplate`: puts all resources in this namespace.
- `resources`: `../../base`, `gatewayclass.yaml`, `envoyproxy.yaml`.
- `components`: `../../components/gateway`.
- Gateway patch: replaces `/spec/gatewayClassName` on the `app` Gateway with `eg`. The component's Gateway names no class.
- NetworkPolicy patches: for `allow-gateway` and `allow-gateway-media`, replace `/spec/ingress/0/from/0`. The new source is pods in the `envoy-gateway-system` namespace labelled `gateway.envoyproxy.io/owning-gateway-name: app` and `gateway.envoyproxy.io/owning-gateway-namespace: boilerplate`.
- Deployment patches: set `replicas: 0` on `worker` and `worker-heavy`.

## Relationships
- `k8s/components/gateway/kustomization.yaml`: pulled in as a component. It brings in the Gateway and NetworkPolicies that this overlay patches.
- `k8s/components/gateway/gateway.yaml`: defines the `app` Gateway. The overlay sets its `gatewayClassName` to `eg`.
- `k8s/components/gateway/networkpolicy.yaml`: defines `allow-gateway` and `allow-gateway-media`. The overlay swaps their first ingress `from` entry for the Envoy Gateway proxy pods.
- `k8s/overlays/kind/gatewayclass.yaml`: added as a resource. It is presumably the `eg` GatewayClass that the Gateway patch refers to.
- `k8s/overlays/kind/envoyproxy.yaml`: added as a resource. It supplies the Envoy Gateway proxy configuration for this overlay.

## Notes
- The patches assume the component's resources have these names (`app`, `allow-gateway`, `allow-gateway-media`) and that the first ingress rule's first `from` entry is the one to replace. A change to the component's layout would break them.
- Workers are scaled to 0 because the rig has no broker: `base/app.env` sets no `NODE_RABBITMQ_URL`, so the app runs its jobs in its own process. This saves about 0.5 GB on the single node. A cluster with a broker keeps the base's one copy.
