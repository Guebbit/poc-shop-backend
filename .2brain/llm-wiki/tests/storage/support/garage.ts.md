---
source: tests/storage/support/garage.ts
generated_at: 2026-12-14T15:56:58.909450+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/storage/support/garage.ts

## Purpose
Starts a throwaway Garage (the S3-compatible server the image store uses in production) in a container, with one bucket and one key, for the `tests/storage` suite. It launches Garage the same way the compose stacks' `media` service does: the image pinned in `compose.yaml`, the committed `docker/garage.toml`, and `--single-node --default-bucket`. The suite therefore tests the production recipe, and a Dependabot bump of the image pin also changes the image the suite runs against.

## Key elements
- `TestGarage` (interface): connection settings returned to tests.
  - `endpoint`: S3 API URL.
  - `webEndpoint`: website endpoint, which picks the bucket by Host (`media.web.garage`).
  - `bucket`, `region`, `accessKeyId`, `secretAccessKey`.
  - `stop()`: removes the container and never rejects.
- `startGarage()`: the only runtime export.
  - Rejects if no container engine is available.
  - Generates a random access key (`GK` + 24 hex digits), a random secret, and a random RPC secret.
  - Calls `startContainer` with image `composeImage('compose.yaml', 'media')`, ports 3900 (S3) and 3902 (web), the label `crew: boilerplate`, and the `GARAGE_*` env vars.
  - Mounts `docker/garage.toml` read-only at `/etc/garage.toml` and runs `/garage server --single-node --default-bucket`.
  - Waits for readiness, then resolves with `http://127.0.0.1:<hostPort>` endpoints, bucket `media` and region `garage`.
- `ready(name, deadline)` (internal): polls `<engine> exec <name> /garage status` every 500 ms until it succeeds or the deadline passes. This mirrors the compose healthcheck.
- Constants: `BUCKET = 'media'`, `S3_PORT = 3900`, `WEB_PORT = 3902`.

## Relationships
- `tests/support/container-engine.ts` supplies `containerEngine`, `containerEngineAvailable` and `startContainer`, which do the container lifecycle work.
- `tests/support/compose-image.ts` supplies `composeImage`, which resolves the image pinned in `compose.yaml`.
- `tests/support/paths.ts` supplies `REPO_ROOT`, used to locate `docker/garage.toml`.
- `tests/storage/image-store.contract.test.ts` and `tests/storage/media-bucket.test.ts` are the storage tests listed as graph neighbors. They run against the instance this file starts.
- `scenarios/support/live-broker.ts` and `src/modules/delivery/domain/fulfillment.ts` are also listed as neighbors, but the file shows no direct interaction with them.

## Notes
- The suite never skips. Without a container engine, `startGarage` rejects with an error naming `CONTAINER_ENGINE` (default podman), because this is the only check of the S3 image store against a real server.
- If readiness times out (60 s), the container is stopped and the readiness error is rethrown.
- The bind mount uses the `ro,Z` options. `Z` relabels for SELinux hosts and does nothing elsewhere.
- Host ports come from `started.hostPorts`, indexed in the same order as the `ports` array (S3 first, web second).
