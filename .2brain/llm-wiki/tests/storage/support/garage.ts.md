---
source: tests/storage/support/garage.ts
source_sha256: c999e5b57b4d4d6c536a53d8783e458915630b30e148ab67f4229efcb185f22c
context_sha256: 0c89bb233be8a0c41eee5071860bea4d4e566814e8a1f9afd43c3358d76a61da
generated_at: 2026-12-15T06:41:06.485764+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/storage/support/garage.ts

## Purpose
Starts a throwaway single-node Garage (the S3-compatible server the image store uses in production) in a container, with one bucket and one key, for the `tests/storage` suite. It starts Garage the way the compose stacks' `media` service does. It uses the image pinned in `compose.yaml`, the committed `docker/garage.toml`, and `--single-node --default-bucket`. The suite therefore exercises the production recipe, and a Dependabot bump of the image pin also moves the suite.

## Key elements
- `startGarage()`: the only function that starts a server.
  - It rejects at once if no container engine is on `PATH`.
  - It generates a random key id (`GK` plus 24 hex digits), a 64-hex secret and a random RPC secret.
  - It starts the container through `startContainer`: image from `composeImage('compose.yaml', 'media')`, name prefix `boilerplate-garage-storage`, label `crew=boilerplate`, ports 3900 (S3) and 3902 (web).
  - It passes `GARAGE_DEFAULT_BUCKET`, `GARAGE_DEFAULT_ACCESS_KEY` and `GARAGE_DEFAULT_SECRET_KEY` as env, and mounts `docker/garage.toml` read-only at `/etc/garage.toml`.
  - It waits for readiness, then resolves with a `TestGarage`.
  - If readiness fails, it stops the container and rethrows the error.
- `TestGarage` (interface): `endpoint` (S3), `webEndpoint`, `bucket`, `region` (`garage`), `accessKeyId`, `secretAccessKey`, and `stop()` (removes the container and never rejects).
- `ready(name, deadline)` (internal): polls `<engine> exec <name> /garage status` every 500 ms until it succeeds or the deadline passes. This mirrors the compose healthcheck. `startGarage` gives it 60 s.
- Constants: `BUCKET = 'media'`, `S3_PORT = 3900`, `WEB_PORT = 3902`.

## Relationships
- `tests/support/container-engine.ts`: supplies `containerEngine`, `containerEngineAvailable` and `startContainer`. They launch the container and return its name, host ports and `stop`.
- `tests/support/compose-image.ts`: `composeImage` reads the pinned `media` image.
- `tests/support/paths.ts`: `REPO_ROOT` locates the Garage config file for the mount.
- `tests/storage/image-store.contract.test.ts` and `tests/storage/media-bucket.test.ts`: the storage suite files that consume this helper. They use the returned connection settings against a real server.

## Notes
- The suite deliberately refuses to skip when no container engine is available. It is the only check of the S3 image store against a real server. The error message names `CONTAINER_ENGINE` (default podman).
- Host ports come from `started.hostPorts`, in the order given in `ports`. Index 0 is S3 and index 1 is web. Both endpoints are `http://127.0.0.1:<port>`.
- `webEndpoint` selects the bucket by Host header (`media.web.garage`). It is what serves `/images/*` to a browser.
- The mount uses the `:ro,Z` options. `Z` relabels the file for SELinux hosts and does nothing elsewhere.
