---
source: tests/unit/scripts/prune-stray-generated.test.ts
generated_at: 2026-12-19T12:50:28.885924+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/prune-stray-generated.test.ts

## Purpose
Unit tests for `pruneStrayGenerated` from `scripts/prune-stray-generated.ts`. Each test builds a scratch git repo in the OS temp dir and checks that the function deletes only stray, git-ignored `*.generated.ts` files. It must keep files the generators own, tracked files and non-generated files.

## Key elements
- **`cleanEnvironment`**: a copy of `process.env` with every `GIT_*` variable removed. It is passed to the `git` commands run in the scratch repo. Inherited `GIT_*` variables (set while a git hook runs) would otherwise make those commands act on the real repo.
- **`touch(file)`**: creates a file, with parent directories, under the scratch root.
- **`beforeEach`**: creates a temp dir, runs `git init`, and writes a `.gitignore` containing `*.generated.ts`. It then seeds the scratch repo with fixture files (all paths are relative to the scratch root, not the real repository):
  - Strays: a generated file in a module directory with no `module.ts` (`ghost`), a generated file under `scenarios/`, and a generated file in a nested directory that holds nothing else.
  - Kept files: a non-generated file beside the stray, a module directory (`real`) with `module.ts` and a generated `jobs` file, a `scenarios/scenarios.generated.ts` file, and a non-generated file under `scenarios/`.
  - A force-added tracked generated file in the `ghost` directory.
- **`afterEach`**: removes the scratch directory.
- **Test "removes ignored strays and keeps owned, tracked and non-generated files"**:
  - Asserts that the sorted return value is exactly the three stray paths.
  - Asserts that the nested directory left empty by the prune no longer exists.
  - Asserts that the tracked file, the non-generated files, the owned module's generated file and the scenarios generated file all remain.
- **Test "keeps every file the generators write"**: creates every path in `SCENARIO_REGISTRY_FILES` plus `PERSONA_NAMES_FILE`. It asserts that none of them appear in the pruned list and that all of them still exist.

## Relationships
- Tests `pruneStrayGenerated(root)` from `scripts/prune-stray-generated.ts`. It takes a repo root and returns the relative paths it removed.
- Imports `PERSONA_NAMES_FILE` from `scripts/contracts/personas-assembly.ts` and `SCENARIO_REGISTRY_FILES` from `scripts/scaffold/scenario-registry.ts`. These are the generator-owned output paths. The second test uses them so the pruner's keep-list stays in sync with what the generators write.

## Notes
- A module directory containing `module.ts` is treated as owned, so its `*.generated.ts` files survive. In a directory with no `module.ts`, only the ignored, untracked generated file is removed.
- Tracked files are kept even though they match the ignore pattern, because the test force-adds one.
