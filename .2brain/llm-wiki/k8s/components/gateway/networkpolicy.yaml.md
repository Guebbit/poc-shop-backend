---
source: k8s/components/gateway/networkpolicy.yaml
source_sha256: b24bd5267efeef7659279273eaf49e558c6992a1c445e8508167fe242d17319f
context_sha256: 576ffc7c05f329b80ad402085b2b457019722f74e362dea55f2052170f946ee8
generated_at: 2026-12-14T10:00:27.198638+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/components/gateway/networkpolicy.yaml

## Purpose
Defines two Kubernetes `NetworkPolicy` resources that let the Gateway's proxy pods reach the `app` and `media` workloads. The base policy (`k8s/base/networkpolicy.yaml`) denies everything else, so these are the only ingress paths opened for Gateway traffic. The proxy runs in the gateway controller's namespace with labels the controller chooses, so this file deliberately leaves its selectors as placeholders for each overlay to patch.

## Key elements
- **`allow-gateway`**: selects pods labeled `app.kubernetes.io/name: app` and allows Ingress on TCP 3000 from the proxy pods.
- **`allow-gateway-media`**: selects pods labeled `app.kubernetes.io/name: media` and allows Ingress on TCP 3902 (the media bucket's web port, which serves `/images/*`) from the proxy pods.
- **Placeholder selectors**: in both policies, the `from` entry's `namespaceSelector` (`kubernetes.io/metadata.name: set-by-the-overlay`) and `podSelector` (`set-by-the-overlay: set-by-the-overlay`) are dummy values that must be patched.
- **Single `from` entry**: the `namespaceSelector` and `podSelector` sit in the same list item, so they combine as AND (proxy pods in that namespace). Splitting them into two entries would make them OR and allow far more traffic.

## Relationships
- **`k8s/base/networkpolicy.yaml`**: supplies the default deny that makes these allow rules necessary.
- **`k8s/components/gateway/kustomization.yaml`**: the Kustomize component that includes this file.
- **`k8s/overlays/kind/kustomization.yaml`**: patches the placeholder selectors for Envoy Gateway, the controller installed in the kind overlay.

## Notes
- Unpatched, the placeholders match nothing, so the Gateway stays blocked. Every overlay that uses this component must patch both policies' selectors.
- Only Ingress is controlled (`policyTypes: [Ingress]`), and only over TCP on the listed ports.
