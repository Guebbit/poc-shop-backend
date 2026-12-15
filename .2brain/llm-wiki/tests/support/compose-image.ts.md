---
source: tests/support/compose-image.ts
source_sha256: cf9e6c31872e11117f71b10d450724285dba2cf3c28e390084c70e0349c79a22
context_sha256: 7a9587eda78952f0b7f2d5355b971b62cba2faff8f720714ebee1d5e9dd6da0a
generated_at: 2026-12-14T15:58:42.310568+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/compose-image.ts

## Purpose
Test helper that reads the image a compose file pins for a given service (`repo:tag@sha256:digest`). The throwaway containers in the Redis and RabbitMQ suites use the same image as dev and production. Because the image is read from the compose file rather than duplicated, a Dependabot bump of that file moves the test suite with it.

## Key elements
- `composeImage(file, service): string` is the only export.
  - It reads `file` (relative to `REPO_ROOT`) synchronously and parses it as YAML.
  - It returns `services[service].image` untouched.
  - It throws an `Error` (`"<file> names no image for the service "<service>"."`) if the service is missing or has no image.

## Relationships
- `./paths` provides `REPO_ROOT`, which the compose file path is resolved against.
- `tests/replicas/support/redis.ts`, `tests/broker/support/rabbitmq.ts` and `tests/storage/support/garage.ts` are neighbouring support modules in the graph. The file's own doc comment names only the Redis and RabbitMQ suites as consumers.
- `tests/cross-cutting/production-topology.test.ts` is also a graph neighbour. Nothing in this file says how it relates.
- `tests/unit/support/compose-image.test.ts` is the unit test for this helper.

## Notes
- The YAML parser is configured with `maxAliasCount: 1000`, not the default of 100. The default guards against hostile documents. The compose files here are trusted and use many anchors.
- The parse result is cast to a loose `{ services?: ... }` shape with no schema validation. Only a missing or empty `image` is detected.
- The file is read on every call, with no caching.
