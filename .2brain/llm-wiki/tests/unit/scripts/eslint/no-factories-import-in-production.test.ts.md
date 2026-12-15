---
source: tests/unit/scripts/eslint/no-factories-import-in-production.test.ts
generated_at: 2026-12-14T16:44:51.112462+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/no-factories-import-in-production.test.ts

## Purpose
A Jest test that checks the repo's real `eslint.config.ts` blocks production code from importing a `factories.ts` builder via `no-restricted-imports`. It runs the actual `eslint` binary as a subprocess instead of using `ESLint#lintFiles`, because the Node API's config loader needs `jiti` to read `eslint.config.ts`, and `jiti` does not resolve inside a Jest worker.

## Key elements
- `ESLINT_BIN`: path to the `eslint` executable, built as `node_modules/.bin/eslint` under `REPO_ROOT`.
- `PROBE_PATH`: a temporary file in `src/modules/notes/`, named with `randomUUID()` (`__factories-import-probe-<uuid>.ts`) so runs don't collide.
- `PROBE_RELATIVE`: the probe path relative to the repo root, which is how eslint reports it and what is passed on the command line.
- `lintProbe()`: runs `eslint --format json --no-warn-ignored <probe>` with `cwd` set to the repo root. It parses stdout and resolves with the first file's `messages` array, or `[]` if there are none. A non-zero exit is expected and ignored. Only a failure to parse the JSON rejects.
- The single test writes `import * as factories from './factories';`, lints it, and expects a message with `ruleId === 'no-restricted-imports'`. The test title says this holds even for the module's own `factories.ts`. An `afterEach` hook deletes the probe file.

## Relationships
- `tests/support/paths.ts` provides `REPO_ROOT`, imported through the `@tests/paths` alias. It is used to build the eslint binary path, the probe path, and the subprocess `cwd`.

## Notes
- The probe must be a real file under `src/modules/notes/`, because `parserOptions.project` resolves against the physical TypeScript program. The header says the sibling `self-barrel-import.test.ts` has the same constraint.
- The probe exists on disk only briefly. `afterEach` removes it with `force: true`, so a missing file is not an error.
- The test only asserts that `no-restricted-imports` fires. It does not check the message text or the number of findings.
