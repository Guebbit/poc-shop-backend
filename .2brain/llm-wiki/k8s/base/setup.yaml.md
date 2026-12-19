---
source: k8s/base/setup.yaml
source_sha256: 5216b9e114c28a195cb76412e344c7cfb00110876c4ee2a549ea9287a739005d
context_sha256: b3695e13bc530308efd6b16c27905c5b3ad6a7941e1174700fb4daadd519967a
generated_at: 2026-12-19T10:32:17.424107+00:00
model: claude-code:claude-sonnet-5-5
---

# k8s/base/setup.yaml

## Purpose
A Kubernetes `Job` named `setup` that runs one-time, per-release initialization before the app rolls out. It syncs Mongo indexes, bootstraps access and tax-rule data, and prepares the media bucket (website config and fixture images). It is the Kubernetes counterpart of compose's `setup` service.

## Key elements
- **Job `setup`**: `backoffLimit: 6` and `restartPolicy: OnFailure`. The retries cover a media bucket that isn't answering yet on a fresh apply.
- **Container `setup`**: uses image `boilerplate-app`. It runs `sh -c` with these steps chained by `&&`:
  1. `scripts/db/sync-indexes.ts`
  2. `src/modules/access/scripts/bootstrap-access.ts`
  3. `src/modules/tax-rules/scripts/bootstrap-tax-rules.ts`
  4. `scripts/db/sync-media.ts`

  Each is run as `node --import tsx <script>`. `args` is used instead of `command`, so the image's dumb-init `ENTRYPOINT` is kept.
- **Config**: `envFrom` loads the `app-env` and `edge-env` ConfigMaps. `NODE_SERVICE_NAME` is set to `api-setup`.
- **Secrets**: the `app-secrets` Secret is mounted read-only at `/run/secrets` with mode `0444`.
- **Scratch space**: an `emptyDir` (64Mi limit) is mounted at `/tmp`.
- **Resources**: requests are 100m CPU and 640Mi memory. The memory limit is 1Gi, and there is no CPU limit.
- **Hardening**:
  - The pod runs as non-root with uid and gid 1000 and the `RuntimeDefault` seccomp profile.
  - It does not automount the service account token.
  - The container has a read-only root filesystem, blocks privilege escalation, and drops all capabilities.

## Relationships
- `compose.production.yaml`: the `setup` command is the same as the compose `setup` service.
- `k8s/base/kustomization.yaml`: presumably lists this file as a base resource, as for the other manifests in `k8s/base`.
- `k8s/base/mongo.yaml` and `k8s/base/media.yaml`: the Job depends on Mongo and the `media` bucket, which these manifests define. It needs no Redis, volume or upload secret.
- `scripts/db/sync-media.ts`: the final step of the chain. It configures the bucket website and loads the fixture images.
- `k8s/rig.sh`: `up` always starts a fresh cluster, so the Job never has to be re-run there.
- `k8s/.kube-linter.yaml`: the lint config for the k8s manifests. The hardening settings above are presumably what the linter checks.

## Notes
- A Job's pod template is immutable. To run the setup again, for example with a new image, delete the Job and apply it again.
- The secrets mount supplies the keys the config loader requires, so no separate upload secret is needed.
- The image name `boilerplate-app` is an unqualified placeholder. Presumably it is overridden by the kustomize overlays or by `rig.sh`, but this file doesn't show that.
