---
source: tests/unit/scripts/eslint/docblock-rule.test.ts
generated_at: 2026-12-19T12:48:55.508342+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/docblock-rule.test.ts

## Purpose
Tests the top-level docblock rule in `eslint.config.ts` (`jsdoc/require-jsdoc` plus its `contexts`) against the real flat config. It runs the actual `eslint` binary, because the rule needs the type-aware parser, which only lints files the tsconfig includes. Each case therefore writes a probe file under this test's folder.

## Key elements
- `ESLINT_BIN`: path to the `eslint` executable in the `node_modules/.bin` folder under `REPO_ROOT`.
- `probeDir`: module-level folder for the current case's probe. Its name includes a `randomUUID()`, so parallel runs never share it.
- `undocumentedLines(source)`: writes `source` to `probe.ts` in a fresh probe dir and spawns eslint with `--format json --no-warn-ignored`, using `cwd: REPO_ROOT`. It resolves with the line numbers of `jsdoc/require-jsdoc` messages only. It ignores the non-zero exit code, since a finding is the expected outcome. It rejects if the JSON output can't be parsed.
- `describe('jsdoc/require-jsdoc contexts')`: its `afterEach` removes `probeDir`. It has three cases:
  - Members of an `export default class` are flagged (lines 3 and 6: a method and a property).
  - Abstract methods and abstract properties are flagged, in both named and default abstract classes (lines 3, 4 and 8).
  - A top-level `require(...)` import is exempt, with or without an `as` cast. A declaration that merely contains one, such as `Object.freeze(require('node:os'))`, is still flagged (line 3 of that probe).

## Relationships
- Imports `REPO_ROOT` from `@tests/paths` (`tests/support/paths.ts`). It uses it to locate the eslint binary, the probe directory and the working directory, and to compute the repo-relative probe path that eslint is given.

## Notes
- The probes are real files created inside the repo tree and deleted after each case. An interrupted run could leave behind `__docblock-probe-<uuid>` folders.
- `probeDir` is shared module state, so it holds only the most recent case's folder. This is safe because cases within the file run sequentially.
- Tests assert exact line numbers, so editing a probe's source lines changes the expected values.
