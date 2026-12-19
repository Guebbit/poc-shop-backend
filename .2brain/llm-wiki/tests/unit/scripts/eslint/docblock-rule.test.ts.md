---
source: tests/unit/scripts/eslint/docblock-rule.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:45:57.063488+00:00
=======
source_sha256: 723a6c983173b3f34ad63053afd3a180c0f0433df003ab0b880756cc64f68215
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-19T06:38:16.905526+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/docblock-rule.test.ts

## Purpose
<<<<<<< HEAD
Tests the top-level docblock rule in `eslint.config.ts` (`jsdoc/require-jsdoc` plus its `contexts`) against the real flat config. Each case writes a small probe file, runs the actual `eslint` binary on it, and checks which lines get flagged. The real binary is needed because the rule depends on the type-aware parser, which only lints files the tsconfig includes.

## Key elements
- `ESLINT_BIN`: path to the `eslint` executable in the `node_modules/.bin` folder under `REPO_ROOT`.
- `probeDir`: module-level variable holding the current case's probe folder. Its name includes a `randomUUID()`, so parallel runs don't collide.
- `undocumentedLines(source)`: creates `probeDir` under `tests/unit/scripts/eslint/` and writes `probe.ts`. It then runs `eslint --format json --no-warn-ignored` with `cwd` set to the repo root. It resolves with the line numbers of messages whose `ruleId` is `jsdoc/require-jsdoc`. The non-zero exit code that eslint returns for findings is ignored. If the JSON can't be parsed, the promise rejects.
- `afterEach`: removes `probeDir` recursively.
- Test cases:
  - Members of an `export default class` are flagged (lines 3 and 6).
  - An abstract method and an abstract property are flagged, in both named and default abstract classes (lines 3, 4 and 8).
  - A `require` import is exempt, with or without an `as` cast. A declaration that only wraps one, such as `Object.freeze(require(...))`, is still flagged (line 3).

## Relationships
- `tests/support/paths.ts`: supplies `REPO_ROOT` (imported through the `@tests/paths` alias). It is used to locate the eslint binary, set the working directory, and place and relativize probe files.

## Notes
- Probe folders are created inside the repo tree, not in a temp dir, so the tsconfig includes them. A run that is killed mid-case could leave a `__docblock-probe-*` folder behind.
- `describe`, `it`, `expect` and `afterEach` are used without imports, so they come from test globals.
=======
Verifies, against the real flat config in `eslint.config.ts`, the top-level docblock rule (`jsdoc/require-jsdoc` plus its `contexts`). It runs the actual `eslint` binary on small probe files. The rule needs the type-aware parser, and that parser only lints files the tsconfig includes. So each case writes its probe under this test's own folder.

## Key elements
- `ESLINT_BIN`: path to the `eslint` executable in the repo's installed dependencies, built from `REPO_ROOT`.
- `probeDir`: module-level variable holding the current case's probe folder. The folder name includes a `randomUUID()`, so parallel runs don't collide.
- `undocumentedLines(source)`: does the following:
  - Creates `__docblock-probe-<uuid>/` and writes `probe.ts` into it.
  - Runs `eslint --format json --no-warn-ignored` on the probe, with `cwd` set to the repo root.
  - Parses the JSON output and resolves with the line numbers of `jsdoc/require-jsdoc` messages only.
  - Ignores the exit code, because a finding exits non-zero, which is the case under test.
  - Rejects if the output can't be parsed.
- `afterEach`: removes `probeDir` recursively.
- Test cases in `describe('jsdoc/require-jsdoc contexts')`:
  - Members of an `export default class` are flagged. The expected lines are 3 and 6, the method and the property.
  - An abstract method and an abstract property are flagged, in both a named and a default abstract class. The expected lines are 3, 4 and 8.
  - A `require` import is exempt, with or without an `as` cast. A declaration that merely contains `require` inside, such as `Object.freeze(require(...))`, is still flagged. Only line 3 is expected.

## Relationships
- Imports `REPO_ROOT` from `@tests/paths`, which resolves to `tests/support/paths.ts`. It is used to locate the eslint binary, set the spawn `cwd`, and place the probe folders.

## Notes
- The probe folder is created under `tests/unit/scripts/eslint/`. If a run is killed before `afterEach` finishes, a stale `__docblock-probe-*` folder may be left behind.
- `probeDir` is shared module state. It is reassigned on each `undocumentedLines` call and cleaned up in `afterEach`. Each test is expected to call the helper once.
- The probe file path passed to eslint is relative to `REPO_ROOT`.
>>>>>>> core
