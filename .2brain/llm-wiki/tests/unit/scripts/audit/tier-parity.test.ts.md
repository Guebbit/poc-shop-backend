---
source: tests/unit/scripts/audit/tier-parity.test.ts
source_sha256: 50351817d20d9b89e7023ef9cb58020c1380e62ce2731b14364bffe83f974839
context_sha256: 77c7867b3fafd0fa320d3f5d0a54d910cc50d4624f3d67179870af90de9925ba
generated_at: 2026-12-14T16:37:35.054038+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/audit/tier-parity.test.ts

## Purpose
Unit tests for the tier-parity audit (`scripts/audit/tier-parity/tier-parity.ts`). Each test builds a real throwaway git repo with an `empty` branch and a `core` branch, then checks how `tierParity` compares the tier branches outside `src/modules/`, after removing counted prefixes and allow-listed paths.

## Key elements
- `repo`, `git(...)`: the temp repo path for the current case, and a helper that runs `git` there with a fixed identity and the environment from `gitEnvironment()`.
- `commit(files)`: writes repo-relative files and commits them on the current branch.
- `BASE`: a `TierParityConfig` with tiers `empty` and `core`, counted prefix `notes/`, and an empty allow-list. Cases extend it with their own entries.
- `beforeEach`/`afterEach`: create the repo, commit a small base on `empty` (one file under `src/kernel/`, one under `src/modules/notes/`, one under `notes/`), branch to `core`, and delete the repo afterwards.
- `tierParity` cases:
  - A difference only under `src/modules/` is ignored.
  - A differing shared file, or a file only one tier has, is listed as `unexplained`.
  - A file under a counted prefix is tallied in `counted` but not listed.
  - An allow-list entry for the matching `between` pair moves a difference to `allowed` and keeps its `reason`.
  - An entry written for another pair does not apply.
  - An entry that no difference needs is reported in `staleEntries`.
  - A missing tier branch makes it throw.
- `formatReport` case: the output contains a `## empty → core` heading and the backticked unexplained path.
- `loadConfig` case: the repo's real tier-parity config file (passed to `loadConfig` by a relative path) loads with at least two tiers, and every allow-list entry has a non-empty `reason`.

## Relationships
- Imports `tierParity`, `formatReport`, `loadConfig` and the `TierParityConfig` type from `scripts/audit/tier-parity/tier-parity.ts`, the code under test.
- Uses `gitEnvironment` from `scripts/git-base.ts` as the environment for its git calls.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor. This file does not import it or reference it.

## Notes
- The `loadConfig` test reads the real config by a path relative to the working directory, so it depends on the test runner's cwd being the repo root. It is the only case that does not use the temp repo.
- `describe`, `it`, `expect`, `beforeEach` and `afterEach` are not imported, so they come from the test runner's globals.
- The report is read as `const [report] = tierParity(...)`, so the cases look at the first pair, `empty` → `core`.
