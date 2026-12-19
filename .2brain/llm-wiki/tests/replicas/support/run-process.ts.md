---
source: tests/replicas/support/run-process.ts
generated_at: 2026-12-19T12:39:01.674463+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/run-process.ts

## Purpose
Runs one of the replicas test folder's plain scripts as a separate Node process against the test rig's stores, and resolves once it exits 0. It stands in for what a cron container's job is to the running app copies. The script shares nothing with them except Mongo and Redis.

## Key elements
- `runSupportProcess(env, script, args)` is the only export. It returns `Promise<void>`.
  - It spawns `node --import tsx <script> ...args` with `cwd` set to `REPO_ROOT`.
  - `env` is the copies' environment, so the script reaches the same Mongo and Redis.
  - `script` is a path under the repository root.
  - `stdio` is `['ignore', 'pipe', 'pipe']`. stdout and stderr are both collected.
  - It resolves on exit code 0. On any other code it rejects with an `Error` that names the script, the exit code and the combined output.
  - A spawn `error` event also rejects.
- `SCRIPT_TIMEOUT_MS` is 60,000 ms. It is the budget for the script to connect, write and exit, and it is passed to `spawn` as `timeout`.

## Relationships
- It imports `REPO_ROOT` from `@tests/paths`, which is `tests/support/paths.ts`. That sets the working directory for the child.
- The graph lists `tests/replicas/notification-fanout.test.ts`, `rolling-restart.test.ts` and `shared-state.test.ts` as neighbors. They are the multi-copy suite's tests and are its likely callers. The file itself only shows that it is a shared helper for that suite.
- `k8s/drill.ts` is also a graph neighbor. The file's content shows no direct interaction with it.

## Notes
- The child gets only the `env` passed in. It does not inherit `process.env`.
- stdin is ignored.
- Output is only surfaced on failure, inside the rejection message.
- If the timeout kills the child, `exit` fires with a null code. The rejection message then reads `exited null`, followed by any output captured so far.
- The module doc points to `docs/build/replicas-testing.md#the-multi-copy-suite` for background.
