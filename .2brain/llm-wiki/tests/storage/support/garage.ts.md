---
source: tests/storage/support/garage.ts
source_sha256: c999e5b57b4d4d6c536a53d8783e458915630b30e148ab67f4229efcb185f22c
<<<<<<< HEAD
context_sha256: 0c89bb233be8a0c41eee5071860bea4d4e566814e8a1f9afd43c3358d76a61da
generated_at: 2026-12-15T06:41:06.485764+00:00
=======
context_sha256: 3c39bceff6ce5ade3ad9c66ce378569142b42815ca9e71bfaa13f9c10ad3481c
generated_at: 2026-12-19T06:31:44.071846+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/storage/support/garage.ts

## Purpose
<<<<<<< HEAD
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
=======
Starts a throwaway single-node Garage (the S3-compatible server the image store uses in production) with one bucket and one key, for the `tests/storage` suite. It launches Garage the way the compose `media` service does: the image pinned in `compose.yaml`, the committed `docker/garage.toml`, and `--single-node --default-bucket`. The suite therefore tests the production recipe, and a Dependabot bump of the image pin moves the suite with it.

## Key elements
- `TestGarage` (interface): the connection settings the store needs.
  - `endpoint`: the S3 API URL.
  - `webEndpoint`: the website endpoint, which picks the bucket by Host (`media.web.garage`).
  - `bucket`, `region`, `accessKeyId`, `secretAccessKey`.
  - `stop`: removes the container and never rejects.
- `startGarage()`: the only export. It does the following:
  1. Rejects up front if `containerEngineAvailable()` is false.
  2. Generates a random Garage key id (`GK` plus 24 hex digits) and a 64-hex-digit secret.
  3. Calls `startContainer` with these settings:
     - the image from `composeImage('compose.yaml', 'media')`;
     - ports 3900 (S3) and 3902 (web);
     - the label `crew=boilerplate`;
     - env vars `GARAGE_RPC_SECRET`, `GARAGE_DEFAULT_BUCKET`, `GARAGE_DEFAULT_ACCESS_KEY` and `GARAGE_DEFAULT_SECRET_KEY`;
     - `docker/garage.toml` mounted read-only at `/etc/garage.toml`;
     - the args `/garage server --single-node --default-bucket`.
  4. Waits for readiness, then resolves with the `TestGarage` settings. Endpoints are `http://127.0.0.1:<mapped host port>`, the bucket is `media`, and the region is `garage`.
- `ready` (internal): polls `<engine> exec <name> /garage status` every 500 ms until it succeeds or the deadline passes. This mirrors the compose healthcheck.

## Relationships
- `tests/support/container-engine.ts`: provides `containerEngine`, `containerEngineAvailable` and `startContainer`, which do the actual container work.
- `tests/support/compose-image.ts`: `composeImage` supplies the Garage image reference for the `media` service.
- `tests/support/paths.ts`: `REPO_ROOT` is used to locate the garage config file for the bind mount.
- `tests/storage/image-store.contract.test.ts` and `tests/storage/media-bucket.test.ts`: the storage tests that use `startGarage` to get a real server.
- `scenarios/support/live-broker.ts`: a graph neighbor. This file shows no direct interaction with it.

## Notes
- The suite refuses to skip when no container engine is found. The error says to set `CONTAINER_ENGINE` (default podman), because this suite is the only check of the S3 image store against a real server.
- Readiness has a 60 s deadline. If it is missed, the container is stopped and the readiness error is rethrown, so no container is left behind.
- The mount option `Z` relabels the file for SELinux hosts and does nothing elsewhere.
- The `crew=boilerplate` label lets a leftover container be traced to its owner.
- The RPC secret, key id and secret are random on every start.
>>>>>>> core
