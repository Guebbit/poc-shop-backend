---
source: scripts/hooks/stale-generated-files.ts
generated_at: 2026-12-14T10:25:30.878363+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/hooks/stale-generated-files.ts

## Purpose
Determines which committed files a regeneration would change. It is the core of the pre-commit hook's "refuse a stale generated file" check. It works from what is being committed, not from the working tree. It exports the index to a scratch folder, regenerates there, and diffs the result. Unsaved peer edits or unstaged regenerated files therefore can't make a stale commit look fresh. Its shape follows Kubernetes' `verify-generated.sh`, an external script.

## Key elements
- `StaleGeneratedOptions` (interface):
  - `repo`: the checkout whose index is being committed.
  - `regenerate(tree)`: regenerates every artifact inside the scratch copy. The caller owns that environment (e.g. linked `node_modules`, the command to run), and the function throws on failure.
  - `indexEnvironment?`: the environment for the index export. It defaults to `process.env`, so git's `GIT_INDEX_FILE` is preserved.
- `staleGeneratedFiles(options)`: the exported entry point. It returns repo-relative paths that regeneration rewrote or added without being tracked. An empty array means everything is current. Steps:
  1. Create a temp dir `verify-generated-*`.
  2. Run `git checkout-index --all --prefix=<scratch>/` against the repo.
  3. Run `git init` and `git add --all` in the scratch dir, so it has its own index and `git ls-files`-based steps work.
  4. Call `regenerate(scratch)`.
  5. Collect `git diff --name-only -z` (rewritten files) plus `git ls-files --others --exclude-standard -z` (new, non-ignored files).
  6. Remove the scratch dir in a `finally` block.
- `git` (internal): wraps `execFileSync('git', ...)` with a given cwd and environment.
- `paths` (internal): splits NUL-terminated `-z` output into a path list.

## Relationships
- `scripts/git-base.ts`: supplies `gitEnvironment()`. It provides the clean environment used for all git commands inside the scratch repo.
- `scripts/hooks/check-generated-fresh.ts`: the pre-commit hook this module serves. It supplies `repo` and `regenerate`, and it leaves git's `GIT_INDEX_FILE` in place.
- `tests/unit/scripts/hooks/stale-generated-files.test.ts`: unit tests for this module. They pass a clean `indexEnvironment`.

## Notes
- The index export uses `process.env` on purpose, so a partial `git commit -- <paths>` exports its temporary index. The scratch repo's commands use the clean environment instead.
- The trailing slash on `--prefix` is required by `checkout-index`.
- Untracked files are reported only when no `.gitignore` covers them.
- Scratch cleanup runs even when `regenerate` or git throws.
