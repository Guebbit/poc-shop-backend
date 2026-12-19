---
source: k8s/components/gateway/gateway.yaml
source_sha256: 33fdef81443210edb5bd339f56409e0ea7a374d079ce0fd39978af5b7eae0234
context_sha256: d5e14932598e051f7c8035c6567dcad53b290f74c8e07b78bcbea24fb9c482e0
generated_at: 2026-12-19T10:32:42.249869+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/components/gateway/gateway.yaml

## Purpose
Defines the Gateway API `Gateway` resource named `app`, the cluster entry point for the test rig. It exposes a single plain-HTTP listener. TLS is deliberately left out: a real deployment supplies its own Gateway with a certificate and an https listener.

## Key elements
- `kind: Gateway` (`gateway.networking.k8s.io/v1`), `metadata.name: app`.
- `spec.gatewayClassName: set-by-the-overlay`: a placeholder value. Each overlay must replace it with the class of the controller it installs.
- Listener `http`: protocol `HTTP`, port `80`.
- `allowedRoutes.namespaces.from: Same`: only routes in the Gateway's own namespace can attach.

## Relationships
- `httproute.yaml` (same component) holds the routes that attach to this Gateway. The `Same` namespace restriction means they must live in the same namespace.
- `kustomization.yaml` (same directory) lists this file as a resource of the gateway component.
- `k8s/overlays/kind/kustomization.yaml` is an overlay that consumes the component. By the file's own comment, it is expected to override `gatewayClassName` with the class of its installed controller.

## Notes
- Applied unmodified, the Gateway references a nonexistent class (`set-by-the-overlay`), so no controller will pick it up.
- There is no HTTPS listener here. Don't add TLS to this file for the real deployment, since that deployment uses its own Gateway.
