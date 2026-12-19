---
source: tests/storage/support/garage.ts
source_sha256: c999e5b57b4d4d6c536a53d8783e458915630b30e148ab67f4229efcb185f22c
context_sha256: 0c89bb233be8a0c41eee5071860bea4d4e566814e8a1f9afd43c3358d76a61da
generated_at: 2026-12-19T12:39:14.957897+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/storage/support/garage.ts

## Purpose
Starts a throwaway Garage (the S3-compatible server the image store uses in production) in a container, with one bucket and one key, for the `tests/storage` suite. It launches Garage the way the compose `media` service does. It uses the image pinned in `compose.yaml`, the committed `docker/garage.toml`, and `--single-node --default-bucket`. So the suite exercises the real deployment recipe, and a Dependabot bump of the image pin also moves the tests.

## Key elements
- `startGarage()` – the only function that starts a server. It:
  - Rejects if no container engine is on PATH. The suite refuses to skip.
  - Generates a random access key id (`GK` + 24 hex digits), a random secret, and a random RPC secret.
  - Starts the container through `startContainer`, with ports 3900 (S3) and 3902 (web) published.
  - Waits up to 60 s for readiness.
  - Resolves to a `TestGarage`.
  - If readiness fails, stops the container and rethrows the error.
- `TestGarage` (interface) – the connection settings:
  - `endpoint` (S3) and `webEndpoint` (website endpoint, which picks the bucket by Host, `media.web.garage`).
  - `bucket` (`media`), `region` (`garage`), `accessKeyId` and `secretAccessKey`.
  - `stop()`, which removes the container and never rejects.
- `ready(name, deadline)` (internal) – polls `<engine> exec <name> /garage status` every 500 ms until it succeeds or the deadline passes. It mirrors the compose healthcheck.
- Constants: `BUCKET = 'media'`, `S3_PORT = 3900`, `WEB_PORT = 3902`.

## Relationships
- `tests/support/container-engine.ts` supplies `containerEngine`, `containerEngineAvailable` and `startContainer`. These handle the container lifecycle and the mapped host ports.
- `tests/support/compose-image.ts` supplies `composeImage`, which resolves the pinned image for the `media` service.
- `tests/support/paths.ts` supplies `REPO_ROOT`, used to locate the Garage config file to mount.
- `tests/storage/image-store.contract.test.ts` and `tests/storage/media-bucket.test.ts` are the suite files in the same directory tree. They are the consumers of this helper.

## Notes
- The container is labelled `crew=boilerplate` and named with the prefix `boilerplate-garage-storage`, so leftovers can be traced to their owner.
- The config mount uses `:ro,Z`. The `Z` relabels for SELinux hosts and does nothing elsewhere.
- The engine is chosen via `CONTAINER_ENGINE`, which defaults to podman.
- Credentials are random per start. They are passed to Garage through `GARAGE_DEFAULT_ACCESS_KEY` and `GARAGE_DEFAULT_SECRET_KEY`.
- Endpoints are `http://127.0.0.1:<host port>`, built from the ports the engine mapped.
