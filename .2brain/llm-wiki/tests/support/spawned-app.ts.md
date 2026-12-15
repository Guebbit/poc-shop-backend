---
source: tests/support/spawned-app.ts
source_sha256: 539a26c83f66a64af20375a51fdfa069cfe91db074cd76ab9556861675c6dc53
context_sha256: bfae27c9e38485fc37097b2a3dd3ad3a83764f133442d8165d052a9430d35802
generated_at: 2026-12-14T16:06:36.936694+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/spawned-app.ts

## Purpose
Shared helpers for test suites that boot the real app as a child process (used by `tests/replicas/` and `tests/broker/`). It provides a free port, a wait for the listener, an environment that boots like a fresh checkout, a marker counter over the child's output, and a single way to stop the child.

## Key elements
- `freePort()`: binds a server to port `0`, reads the OS-assigned port, closes it and resolves with that number. This avoids fixed ports and `EADDRINUSE` clashes between concurrent runs.
- `waitForListening(port, timeoutMs)`: uses `retryUntil` (250 ms interval) to connect to `127.0.0.1:port`. It rejects with a descriptive error if nothing accepts connections within the timeout.
- `bootableEnvironment({ port, dbUri })`: returns `process.env` overlaid with everything the child needs to boot:
  - `NODE_ENV=development`
  - the port (`NODE_PORT` and `PORT`) and `NODE_DB_URI`
  - fixed token, encryption and secret keys
  - `NODE_URL`
  - legal/operator, shop timezone, support and VAT values matching `.env-example`
  - `NODE_LOG_LEVEL=info`
- `createMarkerCounter(marker)`: returns `{ count(), feed(chunk) }`. It counts marker occurrences across streamed chunks, including markers split between two `data` events.
- `stopChild(child)`: sends SIGTERM, waits for `exit` and SIGKILLs after 30 s (`STOP_GRACE_MS`). It resolves with the exit code, or `null` if a signal ended the child, which includes the SIGKILL case. A child that has already exited resolves immediately.

## Relationships
- `tests/support/eventually.ts`: supplies `retryUntil` (imported as `@tests/eventually`), which `waitForListening` uses.
- `tests/replicas/support/copies.ts`: referenced in comments. It waits for the ready line `Server listening on port`, which depends on the `info` log level set here. The single-process copies of `tests/replicas` use `bootableEnvironment`.
- `tests/broker/worker-shutdown.test.ts`: part of the broker suites that share these helpers.
- `src/infrastructure/adapters/logger.ts`, `k8s/drill.ts`, `tests/support/container-engine.ts`: graph neighbors. The file's own content shows no direct interaction with them.

## Notes
- `NODE_ENV` is deliberately `development`, not `test`. `assertModuleConfig` (`src/kernel/module-config.ts`) skips its presence checks under `test`, and this suite wants them to run against the secrets set here.
- Tests load no `.env`, so the child would refuse to boot without the variables set here.
- `NODE_LOG_LEVEL` is forced to `info` so a developer's higher level in `.env` cannot hide the ready line.
- `createMarkerCounter` keeps a tail one character shorter than the marker. This prevents double-counting a marker that ends exactly on a chunk boundary.
- The 30 s kill grace period covers the copy's graceful shutdown (`NODE_SHUTDOWN_DELAY_MS` + `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`, 15 s by default). The kill timer is `unref`'d.
