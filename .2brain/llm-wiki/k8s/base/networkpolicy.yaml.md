---
source: k8s/base/networkpolicy.yaml
source_sha256: a2d1415dcf77247835feaa0d4fdef2a2c2dfdd9a8718f9425ac1ad0e7ff705fa
<<<<<<< HEAD
context_sha256: adb6bff2eac7bce596110cb14aadf2e381e5ad18351c8610ea85fedd35f5abb5
generated_at: 2026-12-14T09:59:33.411053+00:00
=======
context_sha256: d4cb4ef5049fabd97ce9ac7ddeafaac4f092db314513cee791b8566439e733d3
generated_at: 2026-12-19T05:59:42.622628+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# k8s/base/networkpolicy.yaml

## Purpose
<<<<<<< HEAD
Defines the namespace's ingress firewall as Kubernetes `NetworkPolicy` objects: deny all inbound pod traffic by default, then allow specific app-code workloads to reach Mongo, Redis, and the media bucket. Only ingress is restricted; egress stays open because the app needs the SMTP host, OAuth providers and webhook subscribers (default-deny egress is covered in recipe 5 of `docs/operate/deployment-hardening.md`).

## Key elements
- **`default-deny-ingress`**: empty `podSelector` (every pod), `policyTypes: [Ingress]`, no rules, so all inbound connections are refused unless another policy allows them.
- **`allow-mongo`**: targets pods labeled `app.kubernetes.io/name: mongo`. Allows TCP 27017 from `app`, `worker`, `worker-heavy`, `cron`, `setup`, `mongo-init` and `mongo` itself (a one-member replica set connects to its own address).
- **`allow-cache`**: targets `app.kubernetes.io/name: cache` (the Redis `cache` Service). Allows TCP 6379 from `app`, `worker`, `worker-heavy`, `cron`.
- **`allow-media`**: targets `app.kubernetes.io/name: media`. Allows TCP 3900 (the S3 port) from `app`, `worker`, `worker-heavy`, `cron`, `setup`. `setup` switches the bucket's website on and loads fixture images.

All allow rules match source pods with a `podSelector` using `matchExpressions` (`In`) on `app.kubernetes.io/name`, within the same namespace.

## Relationships
- `cache.yaml`, `mongo.yaml` and `media.yaml` define the workloads these policies protect. The `cache`, `mongo` and `media` label values must match their pod labels.
- `kustomization.yaml` presumably includes this file in the base. The file itself does not show this.
- `k8s/components/gateway/networkpolicy.yaml` complements it: the media web port (3902) is opened to the Gateway there, not here.

## Notes
- Requires a CNI that **enforces** NetworkPolicy. On one that does not (e.g. flannel alone) these objects are accepted but do nothing. The file's comments say `k8s/drill.ts` checks that the rig's CNI really drops the traffic.
- Policies are additive: the allow policies work by adding permitted sources on top of the default deny.
- The policies filter pod-to-pod traffic only. Kubelet probes come from the node and are not filtered.
- A new workload that needs Mongo, Redis or media access must have its `app.kubernetes.io/name` added to the relevant `values` list.
=======
Defines the namespace's ingress network policy: a default-deny rule plus three allow rules that open only the ports each backing service needs. Egress is left open (the app needs SMTP, OAuth providers and webhook subscribers). The file notes that default-deny egress is covered in recipe 5 of `docs/operate/deployment-hardening.md`.

## Key elements
- **`default-deny-ingress`**: empty `podSelector` selecting every pod, `policyTypes: [Ingress]` with no ingress rules, so all inbound pod-to-pod connections are refused unless another policy allows them.
- **`allow-mongo`**: selects pods labelled `app.kubernetes.io/name: mongo`. Allows TCP 27017 from `app`, `worker`, `worker-heavy`, `cron`, `setup`, `mongo-init` and `mongo`. `mongo` is included because a one-member replica set connects to its own address.
- **`allow-cache`**: selects `cache` (Redis). Allows TCP 6379 from `app`, `worker`, `worker-heavy` and `cron`.
- **`allow-media`**: selects `media`. Allows TCP 3900 (S3 port) from `app`, `worker`, `worker-heavy`, `cron` and `setup`. `setup` enables the bucket's website and loads the fixture images.

## Relationships
- `mongo.yaml`, `cache.yaml` and `media.yaml` define the workloads that the `mongo`, `cache` and `media` selectors target. The ports opened here (27017, 6379, 3900) are the ones those services serve.
- `kustomization.yaml` is the neighbor that pulls this file into the base.
- The media web port (3902) is not opened here. The file says the gateway component opens it to the Gateway.

## Notes
- Sources are matched only by label (`app.kubernetes.io/name`) within the same namespace. A new workload that needs one of these services must have its name added to the relevant `values` list.
- Policies only take effect on a CNI that enforces NetworkPolicy. On one that doesn't (e.g. flannel alone) they are accepted and do nothing. `k8s/drill.ts` checks that the rig's CNI really drops the traffic.
- The policies cover pod-to-pod traffic only. Kubelet probes come from the node and are not filtered.
>>>>>>> core
