---
source: k8s/components/gateway/networkpolicy.yaml
source_sha256: b24bd5267efeef7659279273eaf49e558c6992a1c445e8508167fe242d17319f
context_sha256: 9aa99620021f9ed68db70726d76881d0128a29863d4aebce10b7d3b1e0844bb8
generated_at: 2026-12-19T10:33:01.703041+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/components/gateway/networkpolicy.yaml

## Purpose
Defines two NetworkPolicies that let the Gateway's proxy pods reach the `app` and `media` workloads. The base policy denies all other ingress to them. The proxy runs in the Gateway controller's namespace with controller-chosen labels, so this file hardcodes no real values. Each overlay patches in the selectors for the controller it installs.

## Key elements
- **`allow-gateway`**
  - Selects pods labelled `app.kubernetes.io/name: app`.
  - Allows ingress (`policyTypes: [Ingress]`) on TCP 3000 from the proxy pods.
- **`allow-gateway-media`**
  - Selects pods labelled `app.kubernetes.io/name: media`.
  - Allows ingress on TCP 3902 from the proxy pods.
  - Per the file's comment, this is the media bucket's web port, which serves `/images/*`.
- **Placeholder selectors**
  - Both policies use a `namespaceSelector` on `kubernetes.io/metadata.name: set-by-the-overlay`.
  - Both also use a `podSelector` on `set-by-the-overlay: set-by-the-overlay`.
  - These are the values overlays must replace.

## Relationships
- `k8s/base/networkpolicy.yaml`: the file's header says this base policy denies everything else. These policies are the exceptions to that deny.
- `k8s/base/app.yaml` and `k8s/base/media.yaml`: the workloads targeted by the `app` and `media` pod selectors. The ports 3000 and 3902 are the ones being opened.
- `k8s/components/gateway/kustomization.yaml`: the component's kustomization, which presumably includes this file.
- `k8s/overlays/kind/kustomization.yaml`: the header names this overlay as patching both policies' selectors for Envoy Gateway.

## Notes
- Unpatched, the placeholders match nothing real, so no Gateway traffic is allowed until an overlay patches both policies.
- Each `from` entry holds `namespaceSelector` and `podSelector` together, which means AND: only the proxy pods in that namespace. Splitting them into two list entries would mean OR, allowing every pod in the namespace plus any pod with those labels. Keep them in one entry.
