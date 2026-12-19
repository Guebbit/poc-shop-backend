---
source: scripts/testing/suites.ts
generated_at: 2026-12-19T10:46:33.164024+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/suites.ts

## Purpose
Defines the test layers, keyed by the name that each `npm run test:*` script passes. For each layer it records which jest path patterns the layer owns and whether its files may run side by side. It lives in its own file so the layer runner and the staged-tests step can read one shared list. `run-suite.ts` runs on import, so it can't be imported for its table.

## Key elements
- **`Suite`** (type): a union of two shapes.
  - Serialized layers have `patterns` and `serialized: true`. Their files run one at a time inside a shard, because the suites share one in-memory mongod.
  - Parallel layers have `patterns`, `serialized: false` and `workerPeakMb`. `workerPeakMb` is the measured cold-cache peak memory of one worker, in MB (ts-jest compiling, roughly 1.5–2.6 GB).
- **`SUITES`** (const): `Record<string, Suite>` with these layers:
  - `unit`: patterns `tests/unit` and `src/modules/.*/tests/unit`. Parallel, `workerPeakMb` 2600.
  - `cross-cutting`: pattern `tests/cross-cutting`. Parallel, `workerPeakMb` 2600.
  - `integration`, `contract` and `fuzz`: each matches `tests/<layer>` and `src/modules/.*/tests/<layer>`. All three are serialized.
- **`isOutsideLightGate(path)`**: returns true for a repo-relative path that is a test file (ends in `.test.ts`) under a `tests/` folder and matches no pattern of the light layers. The pre-commit hook uses it to decide which staged test files need to run by themselves.
- `LIGHT_SUITES` (private): `['unit', 'cross-cutting']`, the layers `complete:light:gates` runs in full on every commit.

## Relationships
- `run-suite.ts` is the layer runner. The header comment says it can't be imported for its table, which is why this file exists. The `SUITES` doc comment says only the worker count for `unit` and `cross-cutting` comes from this file.
- `run-staged-tests.ts` is the staged-tests step. It reads the same list, and `isOutsideLightGate` exists for this pre-commit use.
- `tests/unit/scripts/testing/suites.test.ts` is the unit test for this module.

## Notes
- `serialized` is a property of the layer, not the machine. It applies regardless of how much memory is free.
- `workerPeakMb` exists in the type only for non-serialized layers.
- `SUITES` is exported so an npm script that needs several layers unsharded (the JSON report) can name them instead of copying their jest patterns.
- The patterns are used both as jest path patterns and as `RegExp` sources in `isOutsideLightGate`. That is why they contain regex fragments like `.*`.
- `isOutsideLightGate` matches the whole path against each pattern with an unanchored `RegExp`. It also ignores test files outside a `tests/` folder.
- The file header has a `@see` reference to a build doc on weak machines (the "two mechanisms" section).
