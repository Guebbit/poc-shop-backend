---
source: scripts/testing/measure-scaffold.ts
source_sha256: 762ae05fdff52cec452ea35928cd5d00f3e62c4745880a91b5ed5d7a60533a47
context_sha256: 32e35cb601dd4b93e730c0e937d416ceca8ea69d7779ed4bf4a002276cff1873
generated_at: 2026-12-14T10:33:28.703612+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/measure-scaffold.ts

## Purpose
Backs `npm run measure:scaffold`. It checks whether a freshly scaffolded module passes the repo's own gate. It copies the checkout to a scratch directory, runs the module scaffolder there, then runs the commands a developer would run next and reports PASS/FAIL for each. It is report-only and takes minutes, so it is not part of the commit gate. Run it after changing `scripts/scaffold/` or shared files the scaffolder touches (the roles YAML, the conformance fixture).

## Key elements
- `SCRATCH`: `scaffold-measure` under the OS temp directory. It is outside the repo because `fs.cpSync` refuses a destination inside its own source.
- `PROBE` (`measure-probes`) and `QUIET` (`quiet-things`): the two modules scaffolded. The hyphenated plural exercises every casing. The second uses `--no-audit --tier shop --entity QuietThing`, so the `--no-audit` templates are compiled too.
- `FOLDERS`: `src/modules/<name>` for both modules, used by the checks that name paths.
- `Check` interface: `label`, `command`, `args`, and optional `expectFailure`. When `expectFailure` is true, a non-zero exit counts as a pass.
- `CHECKS`: the ordered list of steps:
  1. Scaffold both modules.
  2. `ts-check`.
  3. ESLint with `--max-warnings 0` on the module folders and `tests/cross-cutting`.
  4. Prettier `--check` on the module folders and their `docs/modules/*.md`.
  5. Jest on the module folders.
  6. The module graph generator with `--check`.
  7. `test:cross-cutting`.
  8. `docs:build`.
  9. A second scaffold of `PROBE` with `--no-regenerate`, which must be refused.
- `run(check)`: logs the label, calls `runIn(SCRATCH, ...)`, and returns whether the outcome matches `expectFailure`.
- Top-level flow: `assembleScratchCopy(REPO_ROOT, SCRATCH)`, then every check runs, then a summary prints and `process.exitCode` is set.

## Relationships
- `scripts/testing/scratch-copy.ts`: provides `assembleScratchCopy`, which builds the scratch copy, and `runIn`, which runs each command in that copy.
- `scripts/modules-on-disk.ts`: provides `REPO_ROOT`, the source checkout that gets copied.

## Notes
- All checks run in the scratch copy, never in the working checkout.
- Every check runs even if an earlier one fails. Results are collected first, then summarized.
- The exit code is 0 only if every check gave its expected answer, otherwise 1. It is set via `process.exitCode` rather than `exit()` so pending output flushes. CI runs it report-only, not as a gate.
- The unit tests in `tests/unit/scripts/scaffold/` cover the pure logic. This script covers what needs a whole checkout: compiling, linting, the modules' own tests, cross-cutting rules, and the docs build.
