---
source: scripts/prune-stray-generated.ts
source_sha256: 2b353b12ba7ed5f322ec4601b1c4e25f6bb727b0900a2693f171c4478e0f0b13
context_sha256: 1d2ed74bb731a95a5b7c646d2d4781e0bdec14c1c843abd1ca2b53bc15cb85fb
generated_at: 2026-12-14T10:29:12.194521+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/prune-stray-generated.ts

## Purpose
Removes gitignored `*.generated.ts` files that the current tier's generators would not write. A working slot that previously visited another branch keeps that branch's gitignored generated output, which breaks `tsc`. This script cleans those leftovers out of a checkout.

## Key elements
- `OWNED_SCENARIO_FILES` (internal) – a set of top-level `scenarios/*.generated.ts` paths that this tier's generators own. It is built from `SCENARIO_REGISTRY_FILES` plus `PERSONA_NAMES_FILE`, so a new generator is picked up automatically.
- `pruneStrayGenerated(repoRoot)` (exported) – returns the repo-relative paths it removed. It works in these steps:
  1. Collects candidates:
     - every `*.generated.ts` (recursive) inside `src/modules/<name>/` folders that have no `module.ts`;
     - top-level `scenarios/*.generated.ts` files not in `OWNED_SCENARIO_FILES`.
  2. Runs `git check-ignore -- <candidates>` and keeps only the ignored paths. Tracked files are never listed, so they are never deleted.
  3. Deletes the ignored files.
  4. Deletes any `src/modules/<name>` folder that has no `module.ts` and no files left in it.

## Relationships
- `scripts/contracts/personas-assembly.ts` – provides `PERSONA_NAMES_FILE`, which is treated as an owned scenario file.
- `scripts/scaffold/scenario-registry.ts` – provides `SCENARIO_REGISTRY_FILES`, which are treated as owned scenario files.
- `scripts/regenerate-artifacts.ts`, `tests/unit/scripts/prune-stray-generated.test.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are graph neighbors. The file's content does not show how they use it.

## Notes
- `git check-ignore` exits 1 when no candidate is ignored, and this is treated as an empty result. Any other failure, such as git missing or the path not being a repository (exit 128), is rethrown.
- `GIT_*` environment variables are stripped before the git call. This is so that variables set by a git hook do not redirect git away from `repoRoot`.
- A module folder with no `module.ts` is treated as not being a module, because the graph steps refuse it.
- A missing `src/modules` or `scenarios` directory is tolerated.
