---
source: scripts/hooks/stale-generated-files.ts
source_sha256: b37a82355bb465fbd6774430ad2ee504c46eecc6451ff58e677b42cf0b376f0f
context_sha256: c8e84a444940727db7b9135c0e78cf199708411baad05552db96e053a87023d0
generated_at: 2026-12-15T05:58:56.292670+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/hooks/stale-generated-files.ts

## Purpose
Determines which committed files a regeneration would change. It is the core of the pre-commit hook's "refuse a stale generated file" check. It works from what is being committed, not the working tree. It exports the git index to a scratch folder, regenerates there, and diffs the result against itself. Unsaved edits or unstaged regenerated files therefore can't make a stale commit look fresh.

## Key elements
- **`StaleGeneratedOptions`** (interface):
  - `repo`: the checkout whose index is being committed.
  - `regenerate(tree)`: regenerates every artifact inside the scratch copy. It owns that copy's environment (such as linked `node_modules` and the command to run) and throws on failure.
  - `indexEnvironment?`: the environment for the index export. It defaults to `process.env`.
- **`staleGeneratedFiles(options)`** (exported): returns repo-relative paths that the regeneration changed. An empty array means everything is current. The steps are:
  1. Create a temp dir (`verify-generated-*`) under the OS temp dir.
  2. Run `git checkout-index --all --prefix=<scratch>/` in the repo to export the index.
  3. Run `git init`, then `git add --all` in the scratch dir, so it has an index to compare against.
  4. Call `options.regenerate(scratch)`.
  5. Collect `git diff --name-only -z`, which lists rewritten files.
  6. Collect `git ls-files --others --exclude-standard -z`, which lists new files that no `.gitignore` covers.
  7. Remove the scratch dir in a `finally` block.
- Private helpers: `git(directory, args, env)` wraps `execFileSync('git', …)` and returns stdout. `paths(output)` splits NUL-terminated `-z` output and drops empty entries.

## Relationships
- Imports `gitEnvironment` from `scripts/git-base.ts`. The scratch-repo git commands (`init`, `add`, `diff`, `ls-files`) run under this "clean" environment.
- `scripts/hooks/check-generated-fresh.ts` is the pre-commit hook that uses this module. It supplies `regenerate` and leaves git's `GIT_INDEX_FILE` in place.
- `tests/unit/scripts/hooks/stale-generated-files.test.ts` tests it. Tests pass a clean `indexEnvironment`.

## Notes
- The index export deliberately uses `indexEnvironment` or `process.env`, not the clean environment. A partial `git commit -- <paths>` sets `GIT_INDEX_FILE` to a temporary index, and the export needs to see that index.
- The trailing slash in `--prefix=<scratch>/` is required by `git checkout-index`.
- Files that regeneration adds but that are gitignored are not reported. Files it adds that aren't ignored are reported, because they should have been committed.
- Errors from `regenerate` or from any git command propagate to the caller. The scratch dir is still cleaned up.
