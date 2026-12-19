---
source: k8s/components/gateway/httproute.yaml
source_sha256: 8006c522630ee4fcce6fa8d5dc13ecb133eb07665c90d7964b098d1f2a545469
context_sha256: 4dbc3629d311d4192591eea522cee2b1a08414fe6337ce7c240e06507b7a8f10
generated_at: 2026-12-19T10:32:51.422490+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/components/gateway/httproute.yaml

## Purpose
A Gateway API `HTTPRoute` named `app` that routes traffic arriving at the gateway. Requests under `/images/` go to the media bucket's web endpoint (Garage, port 3902). All other requests go to the `app` Service (port 3000). The `/images/` rule also rewrites the Host header and adds response headers so the frontend can load images from another origin.

## Key elements
- **`parentRefs: app`**: attaches the route to the Gateway named `app`.
- **`/images/` rule** (`PathPrefix`):
  - `URLRewrite` sets the hostname to `media.web.garage`. Garage selects the bucket from the Host header (`<bucket>.web.garage`, defined in `k8s/base/garage.toml`).
  - `ResponseHeaderModifier` sets `Cross-Origin-Resource-Policy: cross-origin` and `X-Content-Type-Options: nosniff`.
  - Backend: Service `media`, port 3902.
- **Default rule** (no matches): backend Service `app`, port 3000.

## Relationships
- `k8s/components/gateway/gateway.yaml`: defines the Gateway that `parentRefs: app` points to.
- `k8s/base/app.yaml`: provides the `app` Service on port 3000, the default backend.
- `k8s/base/media.yaml`: provides the `media` Service on port 3902, the `/images/` backend.
- `k8s/components/gateway/kustomization.yaml`: includes this file in the gateway component.
- `k8s/overlays/kind/backend-traffic-policy.yaml`: a neighbor in the graph. The file content doesn't show how the two interact.

## Notes
- Only Ready pods are in a Service's endpoints, and the controller reads those endpoints. A pod whose `/readyz` returns 503 is therefore dropped from the route.
- The CORP and nosniff headers match what `src/app/static-assets.ts` sets for locally served images. Garage doesn't set them, so the route adds them.
- The rewritten hostname `media.web.garage` must match the bucket name configured in `k8s/base/garage.toml`.
