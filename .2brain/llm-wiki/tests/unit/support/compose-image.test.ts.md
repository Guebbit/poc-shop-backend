---
source: tests/unit/support/compose-image.test.ts
source_sha256: 6fb87d5d5e372e01e2d6e5ec06eb15d8c84eb9a791993a5149d256dd68c90f23
context_sha256: a53492398b1bf2d73e53a3a4d3277d6f5a3858855f88704f3e7b3c0062f71de8
generated_at: 2026-12-14T16:52:21.324969+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/compose-image.test.ts

## Purpose
Unit tests for the `composeImage` test-support helper. They check that the helper resolves a service's image reference from a Docker Compose file and fails clearly when the service is missing.

## Key elements
- `describe('composeImage')` contains three cases:
  - **Base file, pinned image:** `composeImage('compose.yaml', 'cache')` must return a Redis reference in the form `docker.io/library/redis:<tag>@sha256:<64 hex>`, so the name, tag and digest all come back together.
  - **Overlay-only service:** `composeImage('compose.override.yaml', 'queue')` must return a RabbitMQ reference with a tag containing `management`, plus a sha256 digest. This shows the helper reads services that only the development overlay defines.
  - **Unknown service:** `composeImage('compose.yaml', 'no-such-service')` must throw an error matching `no image for the service "no-such-service"`.

## Relationships
- Imports `composeImage` from `@tests/compose-image`, which corresponds to the neighbor `tests/support/compose-image.ts`. That file is the module under test.

## Notes
- The tests depend on the real contents of `compose.yaml` and `compose.override.yaml`. The service names `cache` and `queue` and the image names must stay in those files, and the images must stay pinned by digest.
- The assertions use regexes and do not hard-code tags or digests, so version and digest bumps will not break them.
- The import uses the `@tests/compose-image` alias. This test lives under `tests/unit/support/`, while the source sits at `tests/support/compose-image.ts`.
