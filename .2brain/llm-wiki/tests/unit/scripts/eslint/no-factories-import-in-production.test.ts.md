---
source: tests/unit/scripts/eslint/no-factories-import-in-production.test.ts
source_sha256: e0e068e8e99be3bd25dc2fc0fee82f0092b5fc1713616540021f086a3f2f0b10
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-15T06:46:07.132267+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/no-factories-import-in-production.test.ts

## Purpose
A Jest test that checks the `no-restricted-imports` block in `eslint.config.ts` that forbids production code from importing a `factories.ts` builder. It runs the real `eslint` CLI against the real flat config instead of using `ESLint#lintFiles`. The Node API's config loader needs `jiti` to read `eslint.config.ts`, and `jiti` does not resolve inside a jest worker. The same reasoning is cited for `self-barrel-import.test.ts`.

## Key elements
- `ESLINT_BIN`: path to the `eslint` executable (`.bin/eslint` inside the installed `node_modules` directory), built from `REPO_ROOT`.
- `PROBE_PATH`: a uniquely named probe file (`__factories-import-probe-<uuid>.ts`) under `src/modules/notes/`. It is a real file because `parserOptions.project` resolves against the physical TypeScript program.
- `PROBE_RELATIVE`: the probe path relative to the repo root, which is how eslint reports and receives it.
- `lintProbe()`: runs `eslint --format json --no-warn-ignored <probe>` via `execFile` with `cwd` set to `REPO_ROOT`. It resolves with the first file's `messages` array, or `[]` if there are none. It ignores the process error, because a non-zero exit on a finding is the expected case. It rejects only if eslint's JSON output can't be parsed.
- The `describe` block has one case. It writes a probe containing `import * as factories from './factories';`, lints it, and asserts that some message has `ruleId === 'no-restricted-imports'`. The case title says this holds even for the module's own `factories.ts`. An `afterEach` removes the probe with `rmSync(..., { force: true })`.

## Relationships
- Imports `REPO_ROOT` from `@tests/paths` (`tests/support/paths.ts`) to locate the eslint binary, the probe file, and the working directory for the CLI.

## Notes
- The probe is written into `src/modules/notes/` for the duration of the test and deleted afterwards. The random UUID in its name avoids collisions with other runs.
- The `./factories` import need not resolve to an existing file. The test checks only that the `no-restricted-imports` rule fires.
