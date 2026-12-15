---
source: tests/support/container-engine.ts
source_sha256: ec6f94b8f5ae114dda5cb40ec6a1823ab62d588f64b488d3851892a7dc264b62
context_sha256: 88dc1f3c521208d302a85a264f9f507f093edaa17f2d1de22f344c19dd8d1d09
generated_at: 2026-12-14T15:58:50.124603+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/container-engine.ts

## Purpose
Test helper for starting a throwaway container using the engine the repo already names (`CONTAINER_ENGINE`, defaulting to podman). It replaces testcontainers, which needs a Docker socket and would force exporting a podman socket as `DOCKER_HOST` everywhere. It is used by suites that need a real service: `tests/replicas` (Redis) and `tests/broker` (RabbitMQ).

## Key elements
- `containerEngine` — the engine binary: `process.env.CONTAINER_ENGINE ?? 'podman'`.
- `ContainerSpec` — input for one container: `image`, `namePrefix`, `ports` (container-side TCP ports), and optional `env`, `labels`, `mounts` (`-v` strings) and `args` (replacing the image's command).
- `RunningContainer` — result: generated `name`, `hostPorts` (in `ports` order) and `stop()`, which never rejects.
- `containerEngineAvailable()` — runs `<engine> info` and returns whether it succeeded.
- `OWNER_LABEL` (`node-backend.owner-pid`) — label holding the pid of the process that started the container. It is exported.
- `orphanedContainerIds(rows, alive?)` — pure function. Takes `ps` rows of `<id> <labels>` and returns the ids whose owner pid is dead. Rows it cannot parse are skipped. The liveness check defaults to `isProcessAlive` and can be injected.
- `startContainer(spec)` — reaps orphans, picks a free host port per requested port, then runs `run -d --rm --name <prefix>-<8 hex of uuid>`. It adds the `node-backend.test=1` and owner-pid labels, then the spec's labels, ports, mounts, env, image and args. It resolves with a `RunningContainer`, or rejects with the engine error.

## Relationships
- Imports `isProcessAlive` from `tests/support/process-alive.ts` to decide whether a container's owner is gone.
- Imports `freePort` from `tests/support/spawned-app.ts` to choose host ports.
- Consumed by the support modules `tests/replicas/support/redis.ts`, `tests/broker/support/rabbitmq.ts` and `tests/storage/support/garage.ts`. The replicas tests (`notification-fanout.test.ts`, `shared-state.test.ts`) are linked to it in the graph.
- `tests/unit/support/container-engine.test.ts` tests it, notably the pure `orphanedContainerIds`.
- `src/infrastructure/adapters/logger.ts` is a graph neighbor, but this file shows no direct use of it.

## Notes
- `--rm` alone does not clean up, because Redis never exits. Every `startContainer` first sweeps containers labelled `node-backend.test` whose owner pid is dead. This catches containers left by a killed jest run that never reached `afterAll`. Containers owned by a live pid (for example a parallel lane) are never touched.
- The sweep is best effort: a failure is reported with `console.warn` and never thrown. If listing the containers fails, nothing is removed.
- The owner pid is read from the `.Labels` string with a regex built from `OWNER_LABEL`, so the label name and the parser cannot drift apart.
- `stop()` runs `rm -f <name>` and ignores any error, so it is safe in `afterAll`.
