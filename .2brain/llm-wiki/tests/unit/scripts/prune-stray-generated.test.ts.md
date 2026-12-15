---
source: tests/unit/scripts/prune-stray-generated.test.ts
generated_at: 2026-12-14T16:49:06.310328+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/prune-stray-generated.test.ts

## Purpose
Unit tests for `pruneStrayGenerated`, which deletes stray git-ignored `*.generated.ts` files while leaving files that are tracked, owned by a generator, or not generated. The tests run against a throwaway git repository created in the OS temp directory.

## Key elements
- `describe('pruneStrayGenerated')`: holds both tests and the shared setup.
- `cleanEnvironment`: a copy of `process.env` with every `GIT_*` variable removed. Git sets these while a hook runs. Without removing them, the scratch repo's git commands would act on the real repository.
- `touch(file)`: creates a file containing `'x'`, plus any missing parent directories, under the scratch root.
- `beforeEach`:
  - Creates the temp dir and runs `git init`.
  - Writes a `.gitignore` containing `*.generated.ts`.
  - Seeds a fixture tree inside the scratch repo (these paths exist only there, not in the real repository):
    - Stray ignored files: three `.generated.ts` files, under a `ghost` module directory, a `nested/domain` directory, and a `scenarios` directory.
    - Files that should survive: a non-generated file in `ghost`, a `module.ts` and a `.generated.ts` file in a `real` module directory, a `scenarios.generated.ts` file and a non-generated file in `scenarios`.
    - One more `.generated.ts` file in `ghost`, force-added with `git add -f` so it is tracked despite the ignore rule.
- `afterEach`: removes the temp dir.
- Test 1, "removes ignored strays and keeps owned, tracked and non-generated files":
  - `pruneStrayGenerated(root)` returns exactly the three stray paths, sorted.
  - The now-empty `nested` directory under `src/modules` is gone.
  - The tracked file, the non-generated files, the `.generated.ts` file in the `real` module, and `scenarios.generated.ts` are all still present.
- Test 2, "keeps every file the generators write": creates every path in `SCENARIO_REGISTRY_FILES` plus `PERSONA_NAMES_FILE` and runs the prune. It then checks that those paths are not in the returned list and still exist on disk.

## Relationships
- `scripts/prune-stray-generated.ts`: provides `pruneStrayGenerated(root)`, the function under test. It returns the removed relative paths.
- `scripts/scaffold/scenario-registry.ts`: provides `SCENARIO_REGISTRY_FILES`, the scenario generator's output files.
- `scripts/contracts/personas-assembly.ts`: provides `PERSONA_NAMES_FILE`, the persona-names output file.
- The second test uses the last two exports as the source of truth for generator-owned files. If a generator gains a new output file and registers it there, the test covers it automatically, so the pruner cannot delete it.

## Notes
- The `.generated.ts` file in the `real` module survives because that module has a `module.ts`. `ghost` has none, so its ignored generated files count as strays. This is inferred from the fixtures and the assertions; the pruner's code isn't shown here.
- The second test's `not.toEqual(expect.arrayContaining(owned))` is weak. It only fails if all owned files are reported removed at once. The `existsSync` check that follows is the one that catches a single deleted file.
- The test relies on the system `git` binary.
