---
source: scripts/testing/suites.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:01:54.251450+00:00
=======
generated_at: 2026-12-19T06:09:09.998681+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/suites.ts

## Purpose
<<<<<<< HEAD
Defines the project's test layers, keyed by the name an `npm run test:*` script passes. For each layer it records which jest path patterns the layer owns and whether its files may run side by side. It lives in its own file so the layer runner and the staged-tests step can read one shared list. `run-suite.ts` runs on import, so it can't be imported just for its table.

## Key elements
- **`Suite`** (type): a union discriminated on `serialized`.
  - `serialized: true` has `patterns` only. These suites share one in-memory mongod, so their files can't run in parallel. This is a property of the layer, not of the machine.
  - `serialized: false` adds `workerPeakMb`, the measured peak cost of one parallel worker in MB. The field exists only on layers that run workers.
- **`SUITES`** (export): `Record<string, Suite>` with five layers.
  - `unit`: `tests/unit` and `src/modules/.*/tests/unit`. Parallel, 905 MB per worker.
  - `cross-cutting`: `tests/cross-cutting`. Parallel, 905 MB per worker.
  - `integration`, `contract` and `fuzz`: each covers `tests/<layer>` and `src/modules/.*/tests/<layer>`. All three are serialized.
- **`LIGHT_SUITES`** (private): `unit` and `cross-cutting`, the layers `complete:light:gates` runs in full on every commit.
- **`isOutsideLightGate(path)`** (export): takes a repo-relative path, as `git diff --name-only` prints it. It returns true when the path is a jest test file (a name ending in `.test.ts`) under a `tests/` folder and matches no light-layer pattern.

## Relationships
- `run-suite.ts` reads `SUITES` to learn each layer's patterns, whether it is serialized, and its worker cost. The header comment says this module exists because `run-suite.ts` can't be imported for its table.
- `run-staged-tests.ts` is the other consumer named in the header. Per `isOutsideLightGate`'s docs, the pre-commit hook runs a staged test file by itself when it falls outside the light gate.
- `tests/unit/scripts/testing/suites.test.ts` is the unit test for this module.

## Notes
- Patterns are regex-style strings, such as `src/modules/.*/tests/unit`. They are passed to jest as-is, and `isOutsideLightGate` also builds `new RegExp(pattern)` from them. Patterns are not anchored, so they match anywhere in the path.
- `isOutsideLightGate` only considers files named `*.test.ts` with `tests/` at the start of the path or after a `/`.
- Adding a layer to `SUITES` doesn't add it to the light gate. That requires editing `LIGHT_SUITES`.
- `SUITES` is exported so that a script needing several layers unsharded (such as the JSON report) can name them instead of hand-copying their jest patterns.
=======
Defines the test layers, keyed by the name that each `npm run test:*` script passes. For each layer it records which jest path patterns the layer owns and whether its files may run side by side. It is a separate file because `run-suite.ts` runs on import, so other modules cannot import its table. This way the layer runner and the staged-tests step read one shared list.

## Key elements
- **`Suite`** (type): a union of two shapes.
  - Serialized layers have `patterns` and `serialized: true`. Their files run one at a time within a shard, because they share one in-memory mongod.
  - Parallel layers have `patterns`, `serialized: false` and `workerPeakMb`. `workerPeakMb` is the measured cold-cache peak memory of one worker, in MB.
- **`SUITES`** (export, `Record<string, Suite>`): the layer table.
  - `unit` and `cross-cutting` are parallel, with `workerPeakMb` of 2600.
  - `integration`, `contract` and `fuzz` are serialized.
  - `unit`, `integration`, `contract` and `fuzz` each match both a top-level `tests/<layer>` path and a `src/modules/.*/tests/<layer>` pattern. `cross-cutting` matches only `tests/cross-cutting`.
- **`isOutsideLightGate(path)`** (export): returns true for a repo-relative path ending in `.test.ts` under a `tests/` folder that no light-gate layer's patterns match. The light-gate layers are `unit` and `cross-cutting`.
- **`LIGHT_SUITES`** (private): `['unit', 'cross-cutting']`, the layers `complete:light:gates` runs in full on every commit.

## Relationships
- `run-suite.ts` and `run-staged-tests.ts` are the two consumers named in the file's header comment. The layer runner reads `SUITES` from here, and the staged-tests step reads the same list.
- `tests/unit/scripts/testing/suites.test.ts` is the unit test for this module.

## Notes
- Patterns are used both as jest path patterns and, in `isOutsideLightGate`, as `new RegExp(pattern)`. They are therefore written as regexes, for example `src/modules/.*/tests/unit`.
- `serialized` describes the layer, not the machine. It is true even when plenty of memory is free.
- A file outside the light gate only runs at commit time when it is staged. The pre-commit hook then runs it on its own.
- `SUITES` is exported so that a script needing several layers unsharded, such as the JSON report, can name them instead of copying jest patterns.
>>>>>>> core
