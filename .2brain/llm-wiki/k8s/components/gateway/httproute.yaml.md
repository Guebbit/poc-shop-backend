---
source: k8s/components/gateway/httproute.yaml
source_sha256: 8006c522630ee4fcce6fa8d5dc13ecb133eb07665c90d7964b098d1f2a545469
context_sha256: 77282c36a3975bdb26ec3fbec27f8a54809946296e17a9bd9542b2d89a514475
generated_at: 2026-12-14T10:00:21.883196+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/components/gateway/httproute.yaml

## Purpose
Defines the Gateway API `HTTPRoute` named `app`. It sends `/images/*` traffic to the media bucket's web endpoint and everything else to the `app` Service.

## Key elements
- **`parentRefs: app`**: attaches the route to the Gateway named `app`.
- **Images rule** (`PathPrefix /images/`):
  - `URLRewrite` sets the Host to `media.web.garage`. The bucket is chosen by the Host header (`<bucket>.web.garage`, per `k8s/base/garage.toml`).
  - `ResponseHeaderModifier` sets `Cross-Origin-Resource-Policy: cross-origin` and `X-Content-Type-Options: nosniff`.
  - Backend: Service `media`, port `3902`.
- **Default rule** (no matches): Service `app`, port `3000`.

## Relationships
- `k8s/base/app.yaml`: presumably defines the `app` Service that the default rule targets on port 3000. The file's comments say a pod whose `/readyz` returns 503 is dropped from the route, because only Ready pods are Service endpoints.
- `k8s/base/media.yaml`: presumably defines the `media` Service that the images rule targets on port 3902.
- `k8s/components/gateway/gateway.yaml`: presumably defines the Gateway that `parentRefs` names (`app`).
- `k8s/components/gateway/kustomization.yaml`: presumably includes this file in the gateway component.

## Notes
- The two response headers are what `src/app/static-assets.ts` sets on locally served images and what Garage does not. They are needed because the frontend loads images from another origin.
- The Host rewrite is required for Garage to select the right bucket.
