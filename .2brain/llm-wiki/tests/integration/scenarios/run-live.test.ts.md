---
source: tests/integration/scenarios/run-live.test.ts
source_sha256: e5f4458186a96fe0e8f7366777e6d710e67f5612c89fdd18ba78b7801568b649
context_sha256: a1ad797f30eb9a2d9c36ff4a5d86024db45e452b91fdeaf9d75504ea48d98dc1
generated_at: 2026-12-14T15:48:54.975890+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scenarios/run-live.test.ts

## Purpose
Integration test for the gates of `scenarios/run-live.ts`, the live entry point that mounts an unauthenticated control surface over real services. It runs the entry as a real child process and checks that each missing safety condition makes the process refuse to start (non-zero exit) before it connects to anything.

## Key elements
- `TSX_BIN`: path to the `tsx` binary under the repo's `node_modules`, used to run the entry.
- `REFUSAL_TIMEOUT_MS` (60s): per-case timeout covering module load plus the refusal.
- `EntryResult`: `{ status, output }`, where `status` is the exit code (`null` if a signal ended it) and `output` is combined stdout and stderr.
- `ALLOWED`: the baseline env of an allowed start (`NODE_ENV=development`, `NODE_E2E_RUN=1`, `NODE_HOST=127.0.0.1`). Each case breaks one of these.
- `runLive(env)`: spawns `scenarios/run-live.ts` with `execFile` asynchronously, with `cwd` set to `REPO_ROOT`. It merges `process.env`, then `ALLOWED`, then the overrides. A value of `undefined` removes the variable. It resolves on `close`.
- `describe` / `it.each`: four refusal cases:
  - `NODE_HOST=0.0.0.0`
  - `NODE_HOST` unset
  - `NODE_E2E_RUN` unset
  - `NODE_ENV=production`

  Each asserts a non-zero exit, output containing `live entry refused to start`, and output naming the offending variable.

## Relationships
- `@tests/paths` (`tests/support/paths.ts`): supplies `REPO_ROOT`, used for the tsx binary path and the child's working directory.
- `scripts/mutation/ci/cli.ts`: no direct use is visible in this file.

## Notes
- A real process is used because importing the entry would boot it.
- Async spawning is deliberate: a blocked event loop stalls the shared `mongod`'s log pipe.
- The `execFile` callback is a no-op because a non-zero exit is the expected outcome. The result comes from the `close` event.
