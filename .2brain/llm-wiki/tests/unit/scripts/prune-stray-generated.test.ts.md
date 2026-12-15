---
source: tests/unit/scripts/prune-stray-generated.test.ts
generated_at: 2026-12-15T06:47:06.773979+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/prune-stray-generated.test.ts

## Purpose
Unit tests for `pruneStrayGenerated`, the script that deletes git-ignored `*.generated.ts` files that no generator owns. The tests run against a throwaway git repository in the OS temp directory, so nothing in the real working tree is touched.

## Key elements
- **Scratch repo setup (`beforeEach`)**: creates a temp dir, runs `git init`, and writes a `.gitignore` containing `*.generated.ts`. It then seeds fixture files inside the scratch repo:
  - Ignored strays: generated files under a `ghost` module directory, directly under `scenarios/`, and under a nested `domain` directory.
  - Owned files: a generated `jobs` file in a `real` module directory that also holds a `module.ts`, and a generated `scenarios.generated.ts` in `scenarios/`.
  - Non-generated files: a plain `keep.ts` in the `ghost` module and a plain `other.ts` in `scenarios/`.
  - A tracked generated file in the `ghost` module, force-added with `git add -f`.
- **`afterEach`**: removes the temp dir.
- **`touch(file)`**: helper that creates parent dirs and writes a file containing `'x'`.
- **`cleanEnvironment`**: a copy of `process.env` with every `GIT_*` variable removed. It is passed to the git commands in setup.
- **Test "removes ignored strays and keeps owned, tracked and non-generated files"**:
  - The returned list of removed paths must be exactly the three ignored strays.
  - The now-empty nested module directory must be gone.
  - The tracked, owned and non-generated files must all still exist.
- **Test "keeps every file the generators write"**: creates every path in `SCENARIO_REGISTRY_FILES` plus `PERSONA_NAMES_FILE`. It asserts that none of them appear in the pruned result and that all of them still exist.

## Relationships
- Tests `pruneStrayGenerated(root)` from `scripts/prune-stray-generated.ts`. The function takes a repo root and returns the removed relative paths.
- Imports `SCENARIO_REGISTRY_FILES` from `scripts/scaffold/scenario-registry.ts` and `PERSONA_NAMES_FILE` from `scripts/contracts/personas-assembly.ts`. These are the generator-owned outputs. The second test uses them to check that the pruner never deletes what the generators write.

## Notes
- `GIT_*` variables are stripped because they are set while a git hook runs. If they were kept, the scratch repo's git commands would act on the real repository.
- A generated file counts as "owned" in two cases in the fixtures. One is a generated file beside a `module.ts` in the same module directory. The other is a file listed by the generators (the `scenarios.generated.ts` fixture). Ownership is inferred from these fixtures and not asserted directly.
- Tracked files are kept even though they match the ignore pattern.
- Directories left empty by pruning are removed (the nested module directory). The `ghost` module directory stays because other files remain in it.
- The first test sorts the result with `toSorted()` before comparing, so removal order is not asserted.
