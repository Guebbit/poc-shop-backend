---
source: k8s/base/namespace.yaml
source_sha256: 4a51f85471112e53872bf00f3cf02fd7165dcd02fc3ffc67d52e556c6b67ca63
context_sha256: 9a7dabda63cad63611273480d8b0812f2e02cc68b4a7d8d7d7a36ffcb3c156ff
generated_at: 2026-12-19T10:31:58.660696+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/namespace.yaml

## Purpose
Defines the single Kubernetes `Namespace` named `boilerplate` that holds the whole stack. Because everything lives in one namespace, `kubectl delete namespace boilerplate` removes all resources, including persistent volume claims. The namespace is also labeled to enforce the Pod Security Admission `restricted` profile.

## Key elements
- `kind: Namespace`, `metadata.name: boilerplate`: the namespace the rest of the base manifests live in.
- Label `pod-security.kubernetes.io/enforce: restricted`: the cluster rejects pods that run as root, keep a privilege, lack a seccomp profile, or mount a host path. The mode is `enforce`, so violations are rejected, not just warned about. No version label is set, so the version defaults to the cluster's own.

## Relationships
- `k8s/base/app.yaml`: the namespace's `restricted` enforcement backs the hardening in `app.yaml`. The file comment says this keeps a manifest edit from drifting away from that hardening, because the cluster refuses non-conforming pods.
- `k8s/base/kustomization.yaml`: the kustomization is the base entry point that composes the manifests. This file is one of its neighbors in the base.

## Notes
- Deleting the namespace is destructive. It also removes persistent volume claims, per the file comment.
- Only the `enforce` label is set. No `audit` or `warn` labels or version pins are present.
