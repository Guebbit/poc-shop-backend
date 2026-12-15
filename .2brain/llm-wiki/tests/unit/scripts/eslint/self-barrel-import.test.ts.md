---
source: tests/unit/scripts/eslint/self-barrel-import.test.ts
source_sha256: 074bdf077dc83044570279f647f7d56d7d5298ffa14211d36d1bf5e7c6aa9e31
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T16:45:25.203421+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/self-barrel-import.test.ts

## Purpose
A liveness test for the `boundaries/dependencies` policy in `eslint.config.ts` that says a module must not import its own barrel. It guards against a past bug where `checkInternals` was left unset, so same-module imports were silently skipped. A clean `npm run lint` looks the same as a dead policy, so this test confirms the rule actually fires.

## Key elements
- `ESLINT_BIN`: path to the `eslint` executable in the installed npm dependencies, built from `REPO_ROOT`.
- `PROBE_PATH`: a uniquely named file (`randomUUID()` in the name) under `src/modules/notes/`, written by the test.
- `PROBE_RELATIVE`: the probe path relative to the repo root, as eslint reports it and as passed on the command line.
- `lintProbe()`: runs the real eslint CLI via `execFile` with `--format json --no-warn-ignored`, using `cwd: REPO_ROOT`. It parses stdout and resolves with the first file's `messages` (or `[]`). It ignores the exit error, because a lint finding exits non-zero and that is the expected result. It rejects only if the JSON can't be parsed.
- Test `a module cannot import its own barrel`:
  - Writes a probe file containing `import { noteService } from '@modules/notes';`.
  - Lints the probe.
  - Asserts that at least one message has `ruleId === 'boundaries/dependencies'`.
  - An `afterEach` hook removes the probe file with `rmSync(..., { force: true })`.

## Relationships
- `tests/support/paths.ts`: supplies `REPO_ROOT` (imported via the `@tests/paths` alias). It is used to locate the eslint binary, the probe file, and the working directory for the subprocess.

## Notes
- It shells out to the eslint binary instead of using `ESLint#lintFiles`. The Node API's config loader needs `jiti` to read `eslint.config.ts`, and that does not resolve inside a jest worker. `apply.test.ts` shells out to `scenarios/apply.ts` for the same reason.
- The probe must be a real file on disk. `parserOptions.project` resolves against the physical TypeScript program, so a virtual path would fail to parse before the boundaries rule ran.
- The random UUID in the filename avoids collisions, and the file is deleted after the test whether it passes or fails.
