---
source: tests/replicas/support/run-process.ts
source_sha256: 244e7ba692b5de2a49b2943af9ec5a76a59ee0a89a65fb0e1c6e70914c2bb672
<<<<<<< HEAD
context_sha256: 13a7c9cb0f0f392a4e86eb2fa33ccf7bbb46d29f6e1e6cf85f5094912bfa7cd8
generated_at: 2026-12-14T15:56:06.482366+00:00
=======
context_sha256: a246599f4ab6103e45a5603876018f0943c81dd784e1f89096a0248ef051648e
generated_at: 2026-12-19T06:31:30.332191+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/run-process.ts

## Purpose
<<<<<<< HEAD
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
=======
Runs one of the plain scripts in the replicas test folder as a separate Node process, using the same environment as the app copies under test. It resolves when the script exits 0. It stands in for a cron container's job: the script shares nothing with the copies except Mongo and Redis.

## Key elements
- `runSupportProcess(env, script, args)` is the only export. It returns `Promise<void>`.
  - It spawns `node --import tsx <script> ...args` with `cwd` set to `REPO_ROOT`.
  - `env` is the environment the copies use, so the script reaches the same Mongo and Redis.
  - `script` is a path under the repository root.
  - stdin is ignored. stdout and stderr are piped and collected.
  - It resolves on exit code 0. On any other code it rejects with an `Error` that holds the script name, the exit code and the combined output.
  - It also rejects on a spawn `error` event.
- `SCRIPT_TIMEOUT_MS` is 60,000. It is passed to `spawn` as `timeout`, and gives the script 60 seconds to connect, write and exit.

## Relationships
- It imports `REPO_ROOT` from `tests/support/paths.ts` (the `@tests/paths` alias) and uses it as the working directory.
- `tests/replicas/rolling-restart.test.ts` and `tests/replicas/shared-state.test.ts` are graph neighbors in the same folder. They are presumably part of the multi-copy suite that the file's header refers to. This file's own content doesn't show how they call it.
- `k8s/drill.ts` is a graph neighbor. This file's content shows no direct interaction with it.

## Notes
- Output is only surfaced on failure, inside the rejection message. On success it is discarded.
- The timeout is enforced by `spawn`. When it fires, the child is killed with the default signal. The process then exits with a null code, so the rejection message reads `exited null`.
- Because `env` is passed whole to `spawn`, the child inherits nothing from the parent's environment beyond what the caller supplies.
>>>>>>> core
