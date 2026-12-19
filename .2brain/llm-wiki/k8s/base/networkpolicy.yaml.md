---
source: k8s/base/networkpolicy.yaml
source_sha256: a2d1415dcf77247835feaa0d4fdef2a2c2dfdd9a8718f9425ac1ad0e7ff705fa
context_sha256: 1d1211d17d288d30921aefdcdfbcba3a88e4a7606b97b69aeab4ff6e5c03f5a0
generated_at: 2026-12-19T10:32:10.262843+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/networkpolicy.yaml

## Purpose
Defines the base set of Kubernetes NetworkPolicies that restrict ingress between pods in the namespace. It denies all ingress by default, then opens specific ports to the workloads that need them (Mongo, Redis, the media bucket). Egress is left open on purpose, because the app needs the SMTP host, OAuth providers and webhook subscribers.

## Key elements
- **`default-deny-ingress`**: selects every pod (`podSelector: {}`) with `policyTypes: [Ingress]` and no rules, so all ingress is refused.
- **`allow-mongo`**: selects pods named `mongo`. Allows TCP 27017 from `app`, `worker`, `worker-heavy`, `cron`, `setup`, `mongo-init` and `mongo`. `setup` and `mongo-init` are the two Jobs that run before the app. `mongo` is included because a one-member replica set connects to its own address.
- **`allow-cache`**: selects pods named `cache` (Redis). Allows TCP 6379 from `app`, `worker`, `worker-heavy` and `cron`.
- **`allow-media`**: selects pods named `media`. Allows TCP 3900 (the S3 port) from `app`, `worker`, `worker-heavy`, `cron` and `setup`. `setup` switches the bucket's website on and loads the fixture images.

All sources are matched by the `app.kubernetes.io/name` label through `matchExpressions` with `In`.

## Relationships
- **`k8s/base/mongo.yaml`, `k8s/base/cache.yaml`, `k8s/base/media.yaml`**: the policies target these workloads (`mongo`, `cache`, `media`) and open their data-store ports.
- **`k8s/base/kustomization.yaml`**: the base kustomization pulls this file in. This is the usual arrangement, but the file doesn't show it.
- **`k8s/components/gateway/networkpolicy.yaml`**: opens the media web port (3902) to the Gateway. This file doesn't open it.
- **`k8s/drill.ts`**: checks that the rig's CNI really drops the traffic these policies should block.
- **`docs/operate/deployment-hardening.md`**: recipe 5 covers default-deny egress, which this file does not do.

## Notes
- The cluster's CNI must enforce NetworkPolicy. On one that doesn't (for example flannel alone), the objects are accepted but have no effect.
- Only pod-to-pod traffic is filtered. The kubelet's own probes come from the node and are not affected.
- Only ingress is restricted. Egress remains open.
- A new workload that needs Mongo, Redis or media must have its `app.kubernetes.io/name` value added to the matching `values` list. Otherwise the default deny blocks it.
