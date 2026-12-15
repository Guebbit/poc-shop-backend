---
source: scripts/testing/suites.ts
generated_at: 2026-12-14T10:34:49.576136+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/suites.ts

## Purpose
Defines the test layers, keyed by the name that `npm run test:*` scripts pass. For each layer it records which jest path patterns it owns and whether its files may run side by side. It is a separate file so the layer runner and the staged-tests step can share one list. `run-suite.ts` runs on import, so it can't be imported just for its table.

## Key elements
- **`Suite`** (type): a union of two shapes.
  - Serialized layer: `patterns` plus `serialized: true`.
  - Parallel layer: `patterns`, `serialized: false` and `workerPeakMb`, the measured peak cost of one parallel worker in MB.
- **`SUITES`** (const): `Record<string, Suite>` with these layers:
  - `unit`: `tests/unit` and `src/modules/.*/tests/unit`. Parallel, 905 MB per worker.
  - `cross-cutting`: `tests/cross-cutting`. Parallel, 905 MB per worker.
  - `integration`, `contract` and `fuzz`: each covers `tests/<layer>` and `src/modules/.*/tests/<layer>`. All three are serialized.
- **`isOutsideLightGate(path)`**: returns true when a repo-relative path is a jest test file (ending in `.test.ts`) under a `tests/` folder that matches none of the light layers' patterns. The match is `/(?:^|\/)tests\/.*\.test\.ts$/`, and each pattern is tested as a `RegExp`.
- **`LIGHT_SUITES`** (not exported): `['unit', 'cross-cutting']`, the layers `complete:light:gates` runs in full on every commit.

## Relationships
- `run-suite.ts` reads `SUITES` to get a layer's patterns and its serialized/parallel setting, using `workerPeakMb` for the worker count of parallel layers.
- `run-staged-tests.ts` uses `isOutsideLightGate` to pick staged test files that the light gate doesn't already cover, so the pre-commit hook can run them on their own.
- `tests/unit/scripts/testing/suites.test.ts` is the unit test for this module.

## Notes
- `serialized` belongs to the layer, not the machine. These suites share one in-memory mongod, so their files can't run side by side however much memory is free.
- `workerPeakMb` exists only on the non-serialized variant of the type.
- Patterns are jest path-pattern strings, and `isOutsideLightGate` also reuses them as regular expressions.
- `SUITES` is exported so a script that needs several layers unsharded (such as the JSON report) can name them instead of hand-copying their jest patterns.
