---
source: tests/unit/scripts/mutation/ci/slice-ignorer.test.ts
source_sha256: d765c37fa7f44db1a8ab8343123cb7c45609ae87665660718aac395f4d8b6de3
context_sha256: 7a772f559402de3198a8ddd3d600df675009deb091b9950a2374faa84e985b3e
generated_at: 2026-12-14T16:47:02.648744+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/ci/slice-ignorer.test.ts

## Purpose
Unit tests for `scripts/mutation/ci/slice-ignorer.ts`, the Stryker ignorer that narrows a mutation run to a line slice. The tests pin the two decisions behind the proof (recorded 2026-09-30, from a real Stryker run) that a whole-file result equals the merged slices: a node that merely "touches" the slice stays in, and no slice means nothing is ignored.

## Key elements
- `node(start, end)`: helper that builds a location object with 1-based `start.line` and `end.line`.
- `pluginWith(slice)`: sets `MUTATION_SLICE` through `setProcessEnvironment`. It then loads a fresh copy of the module inside `jest.isolateModulesAsync`, because the module reads the variable once at load. It returns `strykerPlugins[0].value.shouldIgnore`.
- `describe('parseSlice')`:
  - An unset or empty value gives `undefined`.
  - `'120-240'` gives `{ from: 120, to: 240 }`, and `' 7-7 '` is accepted with its whitespace trimmed.
  - `'abc'`, `'12'`, `'0-5'`, `'9-3'` and `'1-2-3'` throw an error matching `/MUTATION_SLICE/`, so a bad value never falls back to mutating the whole file.
- `describe('outsideSlice')` uses the slice 10–20:
  - A node ending before the slice or starting after it is outside.
  - A node that touches the slice by one line stays in.
  - A node spanning the whole slice stays in.
  - A node with a `null` or `undefined` location is never ignored.
- `describe('the ci-slice plugin')`:
  - With `MUTATION_SLICE=10-20`, a node at lines 30–40 returns `SLICE_IGNORE_REASON`, and a node at lines 15–16 returns `undefined`.
  - With `MUTATION_SLICE` unset, nothing is ignored.

## Relationships
- Imports `SLICE_IGNORE_REASON`, `outsideSlice`, `parseSlice`, the `IgnorerPath` type and `strykerPlugins` from `scripts/mutation/ci/slice-ignorer.ts`, the module under test.
- Imports `setProcessEnvironment` from `@tests/environment`, which is presumably the `tests/support/environment.ts` neighbor. It sets `MUTATION_SLICE` for the plugin tests.
- `tests/support/spec-walk.ts` is a graph neighbor, but this file shows no direct use of it.

## Notes
- The module reads `MUTATION_SLICE` only once, at load, so each plugin test needs an isolated module load.
- `pluginWith` returns `shouldIgnore!` through a non-null assertion. The assignment happens inside the callback, which `isolateModulesAsync` has already awaited.
- The module under test is imported with a long relative path, while the environment helper uses the `@tests/environment` alias.
