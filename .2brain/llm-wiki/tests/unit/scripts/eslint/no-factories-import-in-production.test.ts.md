---
source: tests/unit/scripts/eslint/no-factories-import-in-production.test.ts
generated_at: 2026-12-19T12:49:05.370906+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/no-factories-import-in-production.test.ts

## Purpose
A Jest test that checks the `no-restricted-imports` block in `eslint.config.ts`, which stops production code from importing a `factories.ts` builder. It runs the real `eslint` CLI against the real flat config. The `ESLint#lintFiles` Node API can't be used here because its config loader needs `jiti` to read `eslint.config.ts`, and `jiti` doesn't resolve inside a jest worker. The file follows the same approach as `self-barrel-import.test.ts`.

## Key elements
- `ESLINT_BIN`: path to the `eslint` executable, built from `REPO_ROOT` as `node_modules/.bin/eslint`.
- `PROBE_PATH`: a uniquely named file (`__factories-import-probe-<uuid>.ts`) under `src/modules/notes/`.
- `PROBE_RELATIVE`: the probe path relative to the repo root, as eslint reports it. It is passed to the CLI.
- `lintProbe()`: runs eslint with `--format json --no-warn-ignored` on the probe, with `cwd` set to `REPO_ROOT`. It resolves with the first file result's `messages`, or `[]` if there are none. It rejects only if eslint's JSON output can't be parsed.
- The single test writes `import * as factories from './factories';` to the probe. It asserts that at least one message has `ruleId === 'no-restricted-imports'`, including for the module's own `factories.ts`. An `afterEach` hook deletes the probe with `rmSync(..., { force: true })`.

## Relationships
- `tests/support/paths.ts`: imported through the `@tests/paths` alias for `REPO_ROOT`. `REPO_ROOT` locates the eslint binary, builds the probe path and sets the child process `cwd`.

## Notes
- The probe is a real file inside `src/modules/notes/`, not a virtual one. `parserOptions.project` resolves against the physical TypeScript program. The file exists only for the duration of the test.
- The random UUID in the filename keeps the probe from colliding with other runs.
- A finding makes eslint exit non-zero. The `execFile` callback ignores the error argument and parses stdout.
