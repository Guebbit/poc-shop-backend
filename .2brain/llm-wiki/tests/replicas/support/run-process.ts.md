---
source: tests/replicas/support/run-process.ts
source_sha256: 244e7ba692b5de2a49b2943af9ec5a76a59ee0a89a65fb0e1c6e70914c2bb672
context_sha256: 13a7c9cb0f0f392a4e86eb2fa33ccf7bbb46d29f6e1e6cf85f5094912bfa7cd8
generated_at: 2026-12-14T15:56:06.482366+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/run-process.ts

## Purpose
Provides a helper that runs one of the replicas test folder's plain scripts as a separate Node process against the test rig's Mongo and Redis, resolving when it exits 0. It stands in for what a cron container's job is to the running app copies: a process that shares nothing with them except the data stores.

## Key elements
- `runSupportProcess(env, script, args)`: returns a `Promise<void>`. Spawns `node --import tsx <script> ...args` with `cwd` set to `REPO_ROOT`, the given `env`, stdin ignored and stdout/stderr piped. Resolves on exit code 0. Rejects with an `Error` containing the script name, exit code and the captured stdout/stderr if the exit is non-zero. Also rejects on spawn `error`.
- `SCRIPT_TIMEOUT_MS` (60,000): passed as the spawn `timeout`, which limits how long the script has to connect, write and exit.

## Relationships
- Imports `REPO_ROOT` from `tests/support/paths.ts` (via the `@tests/paths` alias) to use as the working directory. The `script` argument is a path relative to that root.
- Used by the replica tests `notification-fanout.test.ts`, `rolling-restart.test.ts` and `shared-state.test.ts`, which pass in the copies' environment so the script reaches the same stores.
- `k8s/drill.ts` is a graph neighbor, but this file shows no direct interaction with it.

## Notes
- Pass the same `env` the app copies use. The child gets exactly that environment (not merged with `process.env`).
- Output is collected in memory and only surfaced in the rejection error. It is not streamed or logged on success.
- A process killed by the timeout exits with a null code, so the error reads `exited null` (the code is rendered with `String(code)`).
