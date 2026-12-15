---
source: tests/cross-cutting/tests-ignore-the-env-file.test.ts
source_sha256: 62aa1f011d7e20b8d43251183d3dd89a9cc12887e7e0ddd4265dbbfd9c755dcb
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:30:52.478069+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/tests-ignore-the-env-file.test.ts

## Purpose
Guards the rule that a test run never loads a developer's private `.env`. `jest.config.js` points `DOTENV_PATH` at a file that cannot exist, so `src/app.ts`'s `dotenv/config` import finds nothing. This keeps local runs consistent with CI, which has no `.env`. The test spawns a real child process to prove it, and it fails in CI too, because it plants its own `.env` rather than relying on one in the repository.

## Key elements
- `run`: `promisify(execFile)`. It resolves `{ stdout, stderr }` and rejects with the child's error.
- `TSX_BIN`: path to the `tsx` binary under `REPO_ROOT`. It runs the probe.
- `PLANTED_KEY`: `TEST_ENV_ISOLATION_PLANTED_KEY`, a key that exists nowhere else. Seeing it proves this particular `.env` was read.
- `directory`: a per-test temp directory (`env-isolation-` prefix) holding the planted `.env` and the probe. `beforeEach` creates it and writes `TEST_ENV_ISOLATION_PLANTED_KEY=from-the-env-file` into `.env`. `afterEach` removes it.
- `plantedKeyInChild(extraEnv)`:
  - Writes `probe.ts` into `directory`. The probe imports `src/infrastructure/config/dotenv` (the app's own loader) and prints the planted key from the environment.
  - Runs the probe with tsx, with `cwd` set to `directory` (where dotenv looks) and the worker's own environment plus `extraEnv`.
  - Returns the child's stdout, which is the string `'undefined'` when the key was not set.
- Test cases:
  - Default environment: the planted key is `'undefined'`, so the `.env` in the working directory is ignored.
  - Canary: with `DOTENV_PATH` set to the planted file, the key is `'from-the-env-file'`.

## Relationships
- `tests/support/paths.ts`: supplies `REPO_ROOT` (imported as `@tests/paths`). The test uses it to locate the tsx binary and the app's dotenv loader module.

## Notes
- The canary test is what makes the negative test meaningful. Without it, the first case would also pass if the probe could not read a `.env` at all.
- The child is spawned asynchronously, so jest's event loop is not blocked.
