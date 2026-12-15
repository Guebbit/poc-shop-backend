---
source: k8s/components/gateway/gateway.yaml
source_sha256: 33fdef81443210edb5bd339f56409e0ea7a374d079ce0fd39978af5b7eae0234
context_sha256: 688b6df8f36b7cde8cb60952d2d3c577dc3190173912eebaffe5c16897e915e0
generated_at: 2026-12-14T10:00:13.946267+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/components/gateway/gateway.yaml

## Purpose

Defines the Kubernetes Gateway API `Gateway` named `app`, which is the cluster's entry point. It exposes a single plain-HTTP listener on port 80. TLS (a certificate and an https listener) is deliberately left to the real deployment's own Gateway; this test rig has none.

## Key elements

- `kind: Gateway` (`gateway.networking.k8s.io/v1`), `metadata.name: app`.
- `spec.gatewayClassName: set-by-the-overlay`: a placeholder that every overlay must replace with the class of the controller it installs.
- Listener `http`: protocol `HTTP`, port `80`.
- `allowedRoutes.namespaces.from: Same`: only routes in the Gateway's own namespace may attach.

## Relationships

- `k8s/components/gateway/kustomization.yaml` bundles this file as part of the gateway component.
- `k8s/components/gateway/httproute.yaml` holds the route that attaches to this Gateway. Because of `from: Same`, the route must be in the same namespace.
- `k8s/overlays/kind/kustomization.yaml` is an overlay that must supply the real `gatewayClassName` in place of the placeholder.
- `k8s/base/namespace.yaml` defines the namespace. The Gateway sets no namespace of its own, so it lands in whatever namespace kustomize applies. The `Same` restriction is relative to that namespace.

## Notes

- Left unpatched, `set-by-the-overlay` is not a valid class, so the Gateway will not be programmed by any controller.
- The listener has no `hostname`, so it is not restricted to a particular host.
