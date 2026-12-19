---
source: k8s/overlays/kind/backend-traffic-policy.yaml
source_sha256: 1f7e61d06c3b675a1f1263d4e803e9d67abbca13c6253dfcbd8fd32e44f0ad24
context_sha256: a34fa9dcebd2bb2110e4360e49ad30b10fe459d67209a481a71df2cf8f019f80
generated_at: 2026-12-19T10:33:25.244704+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/overlays/kind/backend-traffic-policy.yaml

## Purpose
A kind-overlay Envoy Gateway `BackendTrafficPolicy` named `app`. It closes the proxy's idle upstream connections to `app` after 4 s, which is before Node closes them at 5 s (`NODE_HTTP_KEEP_ALIVE_TIMEOUT_MS`, `src/app/security.ts`). Without it, Envoy can reuse a connection that Node has just closed, and the caller gets a 502 "connection termination".

## Key elements
- `kind: BackendTrafficPolicy` (`gateway.envoyproxy.io/v1alpha1`), `metadata.name: app`.
- `spec.targetRefs`: attaches the policy to the `HTTPRoute` named `app` (group `gateway.networking.k8s.io`).
- `spec.timeout.http.connectionIdleTimeout: 4s`: the only setting. It is deliberately shorter than Node's 5 s keep-alive.

## Relationships
- `k8s/components/gateway/httproute.yaml`: the policy targets the `HTTPRoute` named `app`, which is presumably defined there. The name must match for the policy to attach.
- `k8s/drill.ts`: its idle-gap phase fails without this file, according to the header comment.
- `k8s/overlays/kind/kustomization.yaml`: the kind overlay's kustomization is the neighbor that would include this resource. Its contents aren't visible here.

## Notes
- The 4 s value must stay below Node's 5 s keep-alive timeout. If either number changes, keep that ordering.
- The policy sets no retries on purpose. A retry would mask the 502 failure that the drill is meant to detect.
- The file header links to the Envoy Gateway `BackendTrafficPolicy` API reference.
