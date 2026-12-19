---
source: tests/support/spawned-app.ts
generated_at: 2026-12-19T12:41:24.447824+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/spawned-app.ts

## Purpose
Shared helpers for test suites that boot the real app as a child process (used by `tests/replicas/` and `tests/broker/`). It provides a free port, a wait for the listener, an environment that boots like a fresh checkout, a marker watch over the child's output, and a single way to stop the child.

## Key elements
- `freePort()`: binds a `net` server to port `0`, reads back the OS-assigned port, closes the server and resolves with the port. This avoids fixed ports and the `EADDRINUSE` clashes between concurrent runs.
- `waitForListening(port, timeoutMs)`: uses `retryUntil` (250 ms interval) to open a TCP connection to `127.0.0.1:port`. It resolves once a connection succeeds. On timeout it rejects with an error naming the port and timeout.
- `bootableEnvironment({ port, dbUri })`: returns `process.env` overlaid with the variables a child needs to boot:
  - `NODE_ENV=development`
  - `NODE_PORT` and `PORT`
  - `NODE_DB_URI`
  - fixed token and encryption secrets
  - `NODE_URL`
  - legal and operator details
  - shop timezone
  - support email
  - `NODE_LOG_LEVEL=info`
- `createMarkerCounter(marker)`: returns `{ count(), feed(chunk) }`, which counts occurrences of a marker across streamed output chunks. It keeps a carried-over `tail` so a marker split across two `data` events is still seen.
- `stopChild(child)`: sends SIGTERM and resolves with the exit code. If the child doesn't exit within 30 s (`STOP_GRACE_MS`), it sends SIGKILL and resolves `null`. A child that has already exited resolves immediately with its `exitCode`.

## Relationships
- `tests/support/eventually.ts`: supplies `retryUntil`, which `waitForListening` is built on.
- `tests/replicas/support/copies.ts`: consumes these helpers. The comments say `bootableEnvironment` serves the single-process copies of `tests/replicas`, and that `copies.ts` waits for the ready line `Server listening on port`. That is why the log level is forced to `info`.
- `tests/broker/worker-shutdown.test.ts`: a `tests/broker/` suite, which the module header names as a consumer.
- `tests/support/container-engine.ts`, `k8s/drill.ts` and `src/infrastructure/adapters/logger.ts`: graph neighbors, but this file doesn't visibly use them.

## Notes
- `NODE_ENV` is deliberately `development`, not `test`. Under `test`, `assertModuleConfig` skips its presence checks, and these suites want those checks to run against the secrets set here. The comments place this check in `kernel/module-config.ts`, and the shop settings in `shop/config.ts`.
- Tests load no `.env`, so every required variable is set explicitly. The legal and shop values match what `.env-example` ships. The secrets are fixed hex test values.
- A developer's higher `NODE_LOG_LEVEL` would hide the access line, so it is forced to `info`.
- The marker counter's `tail` is one character shorter than the marker. This stops a marker that ends exactly on a chunk boundary from being counted twice.
- `stopChild` resolves `null` both for signal-terminated children and after the SIGKILL fallback. Its timer is `unref`'d but is never cleared.
- The 30 s grace is set above the default graceful shutdown (`NODE_SHUTDOWN_DELAY_MS` + `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`, 15 s combined).
