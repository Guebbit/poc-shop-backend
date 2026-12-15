---
source: scripts/git-base.ts
source_sha256: 804f89f5a899c60fddc48c62da21a4829616e1e326cabe580f119288a0b1386f
context_sha256: 48f4be3abae87c6c7060d0270bfff5d803273da86321474edcb2aceffad461fa
generated_at: 2026-12-14T10:25:07.381833+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/git-base.ts

## Purpose
Shared helpers for repo scripts that shell out to `git`. It provides a sanitized environment for nested `git` calls (so a calling hook's `GIT_*` variables don't leak in) and a `mergeBase` resolver that determines the commit a diff-based check should compare against.

## Key elements
- `gitEnvironment()`: returns `process.env` with every variable starting with `GIT_` removed. Pass it as `env` to any `execFileSync('git', …)` whose `cwd` or `-C` is not `REPO_ROOT`. The doc comment names these variables as the ones that matter:
  - git's `--local-env-vars` list (`GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE`, …). A hook exports these, and they override the `cwd`/`-C` a nested call was aimed at, so it silently reads the hook's own repo while still exiting 0.
  - `GIT_AUTHOR_*` and `GIT_COMMITTER_*`, which change the identity of whatever the call writes.
  - `GIT_CONFIG_PARAMETERS`/`COUNT`/`KEY_<n>`/`VALUE_<n>`, which inject settings.
- `resolveRef(ref)` (private): runs `git merge-base HEAD <ref>` with `cwd: REPO_ROOT` and returns the trimmed SHA, or `undefined` if git fails.
- `mergeBase(base, scriptName, resolve = resolveRef)`: resolves the merge-base of HEAD and `base`.
  - If `base` resolves, it returns that SHA.
  - If `base` is anything other than the default `origin/main` and does not resolve, it logs an error that mentions `fetch-depth: 0` and `--base=<ref>`, then calls `process.exit(2)`.
  - If the default `origin/main` does not resolve, it retries with `origin/HEAD`.
  - If neither resolves, it logs a "skipping" message and returns `undefined`.
  - The `resolve` parameter exists so tests can inject a fake resolver.

## Relationships
- Imports `REPO_ROOT` from `scripts/modules-on-disk.ts`, which is the `cwd` for `resolveRef`.
- The doc comment states that the FE repo's `scripts/git-base.ts` carries an identical copy of `gitEnvironment`.
- The graph lists these neighbors alongside this file. The file doesn't mention them, so this page doesn't claim how each uses it:
  - audit: `check-clean.ts`, `tier-parity.ts`
  - contracts: `check-asyncapi-breaking.ts`
  - docs: `check-references.ts`, `repo-references.ts`
  - hooks: `check-generated-fresh.ts`, `stale-generated-files.ts`
  - mutation: `run-diff.ts`
  - pairing and testing: `linked-worktree.ts`, `scratch-copy.ts`
  - unit tests: `check-clean.test.ts`, `tier-parity.test.ts`, `code-citations.test.ts`, `repo-references.test.ts`

## Notes
- `mergeBase` returning `undefined` is the caller's cue to skip the check, not fail. This covers a clone with no usable `origin` remote.
- An explicit `--base=<ref>` is never silently replaced by a fallback. Only the default `origin/main` falls back to `origin/HEAD`.
- `mergeBase` terminates the process with exit code 2 on an unresolvable explicit base rather than throwing.
- `resolveRef` runs without `gitEnvironment()`. It is safe only because its `cwd` is `REPO_ROOT` itself, which is the case the `gitEnvironment` doc comment exempts.
