---
source: scripts/testing/suites.ts
generated_at: 2026-12-15T06:01:54.251450+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/suites.ts

## Purpose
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
