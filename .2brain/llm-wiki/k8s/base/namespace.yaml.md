---
source: k8s/base/namespace.yaml
source_sha256: 4a51f85471112e53872bf00f3cf02fd7165dcd02fc3ffc67d52e556c6b67ca63
context_sha256: 2ee16f128dada24fbfb79ed1e1b6ae2ed1261414ed1f3fe4d44294f6e91e53c5
generated_at: 2026-12-14T09:59:20.770877+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/namespace.yaml

## Purpose
Defines the `boilerplate` Kubernetes namespace that holds the whole stack, and enforces the Pod Security Admission `restricted` profile on it. Keeping everything in one namespace means `kubectl delete namespace boilerplate` removes all resources, including claims.

## Key elements
- `kind: Namespace`, `metadata.name: boilerplate`: the single namespace for the stack.
- Label `pod-security.kubernetes.io/enforce: restricted`: the cluster rejects pods that run as root, keep privileges, lack a seccomp profile, or mount host paths. No version label is set, so the version defaults to the cluster's own.

## Relationships
- `k8s/base/kustomization.yaml`: the kustomization pulls this namespace in as part of the base.
- `k8s/components/gateway/gateway.yaml`: the gateway component resources are part of the same stack, so the namespace applies to them as well.

## Notes
- Because the policy is enforced at the namespace level, any manifest edit that weakens the hardening in `app.yaml` is rejected by the cluster instead of drifting silently.
- Only `enforce` is set. There are no `audit` or `warn` labels.
- Deleting the namespace is destructive, since persistent claims go with it.
