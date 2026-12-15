---
source: scripts/audit/check-clean.ts
source_sha256: b78cf0d6ff9ce8448a20213a1fc776fa4a241e06ee95e77c31127db6158ded2d
context_sha256: 32047144cc10e9262d820e113cc5cb491cbafd6c82c77997540b0fc689c4eeff
generated_at: 2026-12-14T10:12:06.550331+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/check-clean.ts

## Purpose

The audit "tripwire" (rule 6 of `scripts/audit/RULES.md`). It detects whether an audit wrote anything outside its own run folder. It takes a snapshot of each repo before the audit and compares against a fresh snapshot afterward. The logic lives here, apart from the CLI wrapper `run-check-clean.ts`, so unit tests can import it without running it.

## Key elements

- `RepoSnapshot`: a record of six string-array views: `head`, `refs`, `stash`, `status`, `index`, `content`.
- `VIEWS` (internal): the git arguments for each non-content view. `status` uses `--porcelain=v2 --ignored`, and `index` uses `ls-files -s` so restaged edits change the object hash.
- `git(repo, args)` (internal): runs git via `execFileSync` and returns the non-empty output lines. It uses a 256 MiB output buffer and sets `GIT_OPTIONAL_LOCKS=0` so the check never takes the index lock.
- `GUARDED_OUTPUTS` (internal): pathspecs for gitignored generated outputs an audit must not rewrite: `openapi.yaml`, `asyncapi*.yaml`, `*.generated.ts` under `src/` and `tests/`, `contracts/rest.generated`, `reports`, `tmp/reports`, `.work`.
- `hashContent(repo)` (internal): returns `<sha256> <path>` rows for the guarded ignored files, all untracked files, and all modified tracked files. A missing file is hashed as `missing`.
- `snapshotRepo(repo)`: exported. Builds a full `RepoSnapshot`.
- `diffSnapshots(before, after, folder)`: exported. Returns `- view: line` and `+ view: line` rows for lines present in only one snapshot, excluding rows inside the run folder.
- `snapshotFile(runFolder, root)`: exported. Returns `<runFolder>/.tripwire.<basename>-<8-char sha256 of root path>.json`.
- `main(argv)`: exported. Takes `snapshot|compare <run-folder> [--repo <path>...]` and returns an exit code.

## Relationships

- `run-check-clean.ts` is the executable entry point. It presumably calls `main`, and the header comment points there for usage and exit codes.
- `scripts/git-base.ts` provides `gitEnvironment()`, the base environment for every git call.
- `tests/unit/scripts/audit/check-clean.test.ts` is the unit test that imports this module.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor, but nothing in this file shows how the two interact.

## Notes

- Exit codes from `main`: `0` for a snapshot taken or a clean compare, `1` for changes found, `2` for bad usage. Usage is bad when the mode is invalid or the run folder is empty or resolves to the current directory.
- `main` always includes `.` as a repo, plus each `--repo` argument. Each repo is resolved to its git top-level, falling back to the given path if that lookup returns nothing.
- Snapshot files are named by the repo directory plus a path hash. Worktrees that share a basename (for example two `slot-4` worktrees) would otherwise overwrite each other.
- Compare mode reports `no snapshot, run \`snapshot\` first` for a repo with no snapshot file. That counts as a change, so the exit code is `1`.
- `isInsideRunFolder` takes the last space-separated token of each row as the path. It treats a row as inside the run folder if the entry is the folder, a parent of it, or a child of it.
- `status --ignored` shows an ignored folder as a single entry, so changes inside one are invisible to it. This is why `GUARDED_OUTPUTS` are hashed by content instead.
- Parsing treats `--repo` values by looking at the preceding argument, so only `--repo <path>` pairs are recognized.
