---
source: scripts/hooks/check-generated-fresh.ts
source_sha256: 4922de2787bdc8d9380243cdbc2980c1a78c60584da08af58a2ef6b563781a6a
context_sha256: f97a7b15ef260807422ca3cbce872a2de8c13dd19958dcdd2f7accae98489ffa
generated_at: 2026-12-14T10:25:17.368402+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/hooks/check-generated-fresh.ts

## Purpose
A check-only pre-commit script (`npm run check:generated`, invoked by `.husky/pre-commit`) that refuses a commit when committed generated files are stale. It never stages files and never writes to the working tree. The generated files covered are everything `regenerate` writes that isn't gitignored: the shared-rules schemas, authorization/frontend-links/cookies/personas YAMLs, `docker/crontab`, tables inside `docs/` and, on a tier with the `observability` module, the alert-rule files.

## Key elements
- `regenerateIn(tree)`: symlinks this checkout's `node_modules` into the scratch tree `tree`, then runs `npx tsx scripts/regenerate-artifacts.ts --no-sync` there with `cwd: tree` and the environment from `gitEnvironment()`. Output is piped and held back, and a non-zero exit throws.
- `stale`: the result of `staleGeneratedFiles({ repo: REPO_ROOT, regenerate: regenerateIn })`, i.e. the files a regeneration would change in what is being committed.
- Top-level flow: if `stale` is non-empty, it prints the stale files to stderr, tells the user to run `npm run regenerate` and stage the results, and exits 1. Otherwise it logs that every committed generated file is current.

## Relationships
- `scripts/hooks/stale-generated-files.ts`: provides `staleGeneratedFiles`, the core comparison logic. This script supplies the repo root and the `regenerate` callback.
- `scripts/git-base.ts`: provides `gitEnvironment()`, used as the environment for the regeneration subprocess.
- `scripts/modules-on-disk.ts`: provides `REPO_ROOT`, used as the repo to check and as the source of the `node_modules` symlink.

## Notes
- Regeneration happens in a scratch copy of the index, not the working tree, so the check reflects what is being committed.
- `--no-sync` skips the frontend sync.
- The scratch tree reuses this checkout's dependencies through a symlink.
