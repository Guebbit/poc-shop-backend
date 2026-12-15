---
source: tests/replicas/support/copies.ts
source_sha256: 84425ee7f6fd3651e2f3c38425995174f30bd74738eed769794d51062acf59bf
context_sha256: a186bae32a8073d4c875f96f92e31ee6cac5942c779981e66eb562a8b590157c
generated_at: 2026-12-14T15:55:17.806244+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/copies.ts

## Purpose
Test-support harness that boots N independent single-process copies of the app (each its own `node --import tsx src/main.ts`, one port each) over one shared ephemeral Mongo, with a round-robin proxy in front. It models orchestrator replicas: nothing forks from a primary, and each copy is signalled by its own pid with a single SIGTERM, like a kubelet.

## Key elements
- `withReplicas({ count, env? }, use)`: the main entry point. Builds the rig, passes it to `use`, and stops everything however `use` ends (including boot failure).
- `Copy` (interface): `name` (`copy-N`), stable `port`, `stop()` (SIGTERM, SIGKILL after 30 s) and `start()` (reboot on the same port, waiting until it listens).
- `Replicas` (interface): `copies`, `proxy`, `direct(index)` (copy base URL bypassing the proxy), `environment` (env for an outside process that needs the same stores; it names a port nothing listens on), and `stop()`.
- `BOOT_TIMEOUT_MS` (90 s): the one deadline for a copy's boot (port open, then ready line).
- `copyEnvironment`: layers `bootableEnvironment` defaults, then `NODE_URL` set to the proxy's public URL, `NODE_TRUST_PROXY_HOPS: '1'`, then the case's `env` overrides.
- `bootCopy`: spawns the child, captures the last 40 output chunks, and waits for the port and the ready marker (`Server listening on port`). On failure it stops the child and throws an error that includes the captured output.
- `startInOrder`: starts copies sequentially.
- `proxyKnowsEveryCopy`: waits until the proxy's `readyNames()` covers every copy.

## Relationships
- `scenarios/support/ephemeral-mongo.ts` and `scenarios/support/ephemeral-mongod.ts`: `startEphemeralMongo` is called with `startInProcessMongod` to provide the shared database, whose connection URI is given to each copy and whose stop function is called on teardown.
- `tests/replicas/support/round-robin.ts`: `startRoundRobinProxy(() => copies)` provides the proxy. It reads the copies list on each poll, and `readyNames()` is used to confirm readiness.
- `tests/support/spawned-app.ts`: provides `bootableEnvironment`, `createMarkerCounter`, `freePort`, `stopChild` and `waitForListening`.
- `tests/support/eventually.ts`: `retryUntil` is used for the ready-line wait and the proxy-ready wait.
- `tests/support/paths.ts`: `REPO_ROOT` is the spawn `cwd` and the base for the Mongo `dbPath`.
- `tests/replicas/notification-fanout.test.ts`, `tests/replicas/rolling-restart.test.ts`, `tests/replicas/shared-state.test.ts`: the replica test cases that consume this rig.
- `src/infrastructure/adapters/logger.ts`: no direct interaction is visible in this file.

## Notes
- The proxy starts first, on an OS-chosen port, because its URL is the copies' public address. Every copy gets the same `NODE_URL`, so tokens name one issuer, as behind a real balancer.
- Copies boot sequentially, since the first tsx compile warms the cache for the rest. The proxy is only handed to the case once it has seen every copy ready, which avoids 503s on the first request.
- The command is `node --import tsx`, not `npx tsx`, so the pid being signalled is the app's.
- The ready-line detection uses `createMarkerCounter`, which is safe when the line is split across `data` events.
- The ready wait gets whatever remains of the single `BOOT_TIMEOUT_MS` deadline after the port wait.
- Mongo's `dbPath` is `tmp/test/replicas-mongo/<uuid>` under the repo, not the shared OS tmpdir. It is removed on stop.
- Stop order is proxy, then copies, then Mongo, then the db dir.
- `Copy.stop()` is a no-op if the copy never started. A restarted copy's new process is appended to the internal `running` list, so `stopAll` stops every process the rig has started.
- Redis is not provisioned here. A case supplies any Redis settings through `env`.
- The default timeout and the 15 s app shutdown deadline are separate: `stopChild` waits past the app's own deadline.
