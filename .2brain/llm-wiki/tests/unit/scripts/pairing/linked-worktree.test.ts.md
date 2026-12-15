---
source: tests/unit/scripts/pairing/linked-worktree.test.ts
source_sha256: d6818d173f932cc0e555bf94effdb45ee7f5e4a124aca02747d2542932f95b8e
context_sha256: d6926d4fe5b64a16741b3ecc9592e813b28b73ea8b31b9db2580bdf63653799d
generated_at: 2026-12-14T16:48:21.928546+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/pairing/linked-worktree.test.ts

## Purpose
Jest tests for `isLinkedWorktree` and `writesIntoMainFromWorktree`, plus the `sync:frontend` refusal built on them. Everything runs against real throwaway git repositories, because which checkout is a worktree is git's answer and a stubbed git would only test the stub.

## Key elements
- `TSX` / `SYNC`: absolute paths to the repo's `tsx` binary and `scripts/pairing/sync-to-frontend.ts`. The CLI is run from directories that have no `node_modules`.
- `REFUSAL` (`'Refusing to write into'`): the guard's message.
- `GATE_REFUSAL` (`'Refusing to copy'`): the staleness gate's message, which is the next refusal after the guard.
- `git(directory, ...argv)`: runs git via `execFileSync` with a test identity (`-c user.name/user.email`) and `env: gitEnvironment()`. It throws on a non-zero exit.
- `makeRepository(name)`: creates `<sandbox>/<name>` with one empty commit and a linked worktree `<name>-worktree` on branch `lane`. It returns `{ main, linked }`.
- `runSync(cwd, frontend, ...flags)`: runs the CLI through `spawnSync` with `FRONTEND_PATH=frontend`. It returns `{ status, stderr }`.
- `beforeEach` / `afterEach`: create and remove a temp `sandbox` directory (`mkdtempSync` under `tmpdir()`).
- Test groups:
  - `isLinkedWorktree`: false for a main tree, true for a linked worktree, and it answers for the checkout from a nested directory. It returns `undefined` outside any git checkout.
  - `writesIntoMainFromWorktree`: true only for a linked-worktree backend writing into the frontend's main checkout. It is false for worktree → worktree, main → main, and a frontend that isn't a git checkout.
  - `sync:frontend from a linked worktree`: the CLI exits 1 with `REFUSAL` and without `GATE_REFUSAL`. With `--dry` it gets past the guard and hits `GATE_REFUSAL`.

## Relationships
- `scripts/pairing/linked-worktree.ts`: provides `isLinkedWorktree` and `writesIntoMainFromWorktree`, the code under test.
- `scripts/git-base.ts`: provides `gitEnvironment()`, used for the sandbox git calls and for the spawned CLI's environment.

## Notes
- `gitEnvironment()` matters under the pre-commit hook. Git exports `GIT_DIR`/`GIT_WORK_TREE` there, and those would override `cwd`. Without it the sandbox's `init`/`commit`/`worktree add` would hit the real checkout. They would also leak into the CLI's own `isLinkedWorktree` calls.
- `runSync` sets `npm_config_yes=false` and `npm_config_offline=true`. This keeps the staleness gate's `npx tsx` from downloading tsx when there is no `node_modules`.
- The `--dry` test treats the staleness gate failure as the expected outcome. In a throwaway directory with no contract to check, the gate fails, which shows the guard was passed.
- `jest.setTimeout(60_000)` is set in the CLI `describe` block, because each case spawns `tsx`.
