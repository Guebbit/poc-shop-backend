---
source: stryker.json
source_sha256: 1778434c24c6165bdb11e1a07eabbf877b964f2f39604469eb426178155a64ae
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T12:30:09.574767+00:00
model: claude-code:claude-sonnet-5-5
---

# stryker.json

## Purpose
Configuration for Stryker Mutator, the mutation-testing tool. It runs Jest as the test runner and measures how well the test suite catches injected code changes (mutants) in the application's source. It exists so mutation scoring can run with a restricted, faster test set and reports written under `tmp/`.

## Key elements
- **`testRunner` / `jest`**: Uses Jest with a custom project type and a separate mutation-specific Jest config file. `enableFindRelatedTests` is on. An inline `testPathIgnorePatterns` excludes `node_modules`, contract, fuzz, journey, replica, broker, storage and real-zammad tests, the contract-bundles test, `tmp/` and `.claude/worktrees/`.
- **`mutate`**: Mutates `src/infrastructure`, `src/kernel`, `src/domain-primitives` and `src/modules/*`. Excludes `*.generated.ts`, module `index.ts` files, module `tests/`, and two scripts: `bootstrap-access.ts` and `refresh-breached-passwords.ts`.
- **`ignorePatterns`**: `tmp/**`, `dist/**`, `docs/**`, `.claude/**`.
- **`reporters`**: `html`, `clear-text`, `progress` and `json`. The HTML and JSON report files are written under `tmp/reports/mutation/`.
- **`coverageAnalysis: "perTest"`**: Runs only the tests that cover each mutant.
- **`incremental` / `incrementalFile`**: Incremental runs are enabled, with state stored under `tmp/reports/`.
- **`thresholds`**: `high` 80, `low` 60, `break` null, so a low score never fails the run.
- **Runtime limits**: `timeoutMS` 30000, `dryRunTimeoutMinutes` 20, `concurrency` 4, `maxTestRunnerReuse` 1. The last setting restarts the test runner after each mutant run.
- **`tempDirName`**: `tmp/stryker`.
- **`$schema`** and **`packageManager`**: The schema points to the local Stryker schema, and the package manager is `npm`.

## Relationships
No graph neighbors. It refers to a Jest config file and to the Stryker schema in `node_modules/@stryker-mutator/core` by path only.

## Notes
- `break: null` means mutation score is informational only. It will not fail CI unless changed.
- The Jest ignore patterns skip slower or externally dependent suites, so mutants are scored only against the remaining tests.
- Reports, temp files and incremental state all live under `tmp/`, which is also excluded from mutation and from Jest.
