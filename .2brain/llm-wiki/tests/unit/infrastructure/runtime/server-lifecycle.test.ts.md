---
source: tests/unit/infrastructure/runtime/server-lifecycle.test.ts
source_sha256: b22c5798e48d90034bcc8e9aae32fbbf28ec0273abb4821455426bd6ff8ff114
context_sha256: bced4389823c6e328ed2c734e79d08fee4f140e539e73eaef71a00c35b7c13fe
generated_at: 2026-12-14T16:30:28.953814+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/server-lifecycle.test.ts

## Purpose
Unit tests for `src/infrastructure/runtime/server-lifecycle.ts`, covering binding a server, a failed boot, and closing a server that still has connections open. They use real sockets on an ephemeral loopback port (`127.0.0.1`, port 0), not stubs, because the behaviour under test belongs to Node and Express.

## Key elements
- `listenEphemeral()` — helper that calls `listenOn(express(), 0, '127.0.0.1')`.
- `portOf(server)` — helper that reads the assigned port from `server.address()`.
- `describe('listenOn')`
  - Resolves with a server whose `listening` is `true`.
  - Rejects with `code: 'EADDRINUSE'` when the port is already held, rather than reporting success.
- `describe('closeServer')`
  - Closing resolves to `undefined` and does not wait on an idle keep-alive connection. The test makes one request through a keep-alive `http.Agent` first.
- `describe('closeServer with a stream open')`
  - Sets `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS` to `'600000'`, far past the test timeout, so only ending the stream can let `close()` finish.
  - Opens an SSE stream at `/stream` via `openSseStream(response, 'user-1', () => Promise.resolve(true))`.
  - After `closeServer`, expects the client to receive a body matching `/^retry: \d+\n\n$/`. That is, the server ends the stream with a reconnect delay.
- `describe('failBoot')`
  - With `process.exit` mocked, it runs the teardown callback and then exits with code `1`.
  - It still exits with `1` when the teardown rejects.

## Relationships
- `src/infrastructure/runtime/server-lifecycle.ts` — the module under test: `listenOn`, `closeServer`, `failBoot`.
- `src/infrastructure/http/sse.ts` — supplies `openSseStream`, used to hold an SSE connection open while the server closes.
- `tests/support/environment.ts` — supplies `setEnvironment`, which sets the shutdown-timeout env var. It is imported as `@tests/environment`.

## Notes
- The `failBoot` tests spy on `process.exit` and call `mockRestore()` at the end of each test. If an assertion fails first, the restore is skipped.
- The `closeServer` tests call `agent.destroy()` and `closeServer(holder)` themselves for cleanup.
- Whether `setEnvironment` is reset between tests is not visible in this file.
