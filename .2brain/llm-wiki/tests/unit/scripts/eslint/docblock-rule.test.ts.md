---
source: tests/unit/scripts/eslint/docblock-rule.test.ts
generated_at: 2026-12-14T16:44:33.670021+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/docblock-rule.test.ts

## Purpose
Tests the top-level docblock rule in `eslint.config.ts` (`jsdoc/require-jsdoc` plus its `contexts`) against the real flat config. It spawns the actual `eslint` binary, because the rule needs the type-aware parser, which only lints files included by the tsconfig. Each case therefore writes a probe file into a folder under this test's directory.

## Key elements
- `ESLINT_BIN`: path to the `eslint` executable in the installed dependencies (`node_modules/.bin/eslint` under `REPO_ROOT`).
- `probeDir`: module-level variable holding the current case's probe folder. The name is `__docblock-probe-<uuid>`, so parallel runs never collide.
- `undocumentedLines(source)`: writes `source` to `probe.ts` in a fresh probe dir and runs eslint with `--format json --no-warn-ignored` on it. It resolves with the line numbers of messages whose `ruleId` is `jsdoc/require-jsdoc`. The non-zero exit code eslint returns when it finds problems is ignored. If the JSON can't be parsed, the promise rejects.
- `afterEach`: removes `probeDir` recursively.
- Test cases in the `jsdoc/require-jsdoc contexts` suite:
  - Members of an `export default class` are flagged (lines 3 and 6).
  - Abstract methods and abstract properties are flagged, in both named and default abstract classes (lines 3, 4, 8).
  - A `require(...)` import is exempt, with or without an `as` cast. A declaration that merely contains one, such as `Object.freeze(require(...))`, is still flagged (line 3).

## Relationships
- Imports `REPO_ROOT` from `@tests/paths` (`tests/support/paths.ts`). It uses it to locate the eslint binary, the working directory for the child process, and the probe file's path relative to the repo root.

## Notes
- The tests write real files into the source tree and delete them afterwards. A crash mid-run could leave a `__docblock-probe-*` folder behind.
- `describe`, `it`, `expect` and `afterEach` are used without being imported, so the test runner must provide them as globals.
