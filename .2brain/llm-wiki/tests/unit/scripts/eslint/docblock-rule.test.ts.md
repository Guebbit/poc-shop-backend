---
source: tests/unit/scripts/eslint/docblock-rule.test.ts
generated_at: 2026-12-15T06:45:57.063488+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/docblock-rule.test.ts

## Purpose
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
