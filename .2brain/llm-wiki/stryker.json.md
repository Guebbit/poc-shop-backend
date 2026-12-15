---
source: stryker.json
source_sha256: 1778434c24c6165bdb11e1a07eabbf877b964f2f39604469eb426178155a64ae
context_sha256: f6ef82a3cdbca460d157d93ee1f2b852e82372ee5966cefd6ca40be87766f05c
generated_at: 2026-12-14T15:15:57.956302+00:00
model: claude-code:claude-sonnet-5-5
---

# stryker.json

## Purpose
Configuration for Stryker Mutator, the mutation-testing tool. It runs mutation testing through Jest and measures how well the existing tests detect injected code changes in the application source.

## Key elements
- **`testRunner` / `jest`**: Uses Jest with `projectType: "custom"` and `jest.config.mutation.js`. `enableFindRelatedTests` is on. The inline `config.testPathIgnorePatterns` excludes the following from mutation runs:
  - contract tests
  - fuzz tests
  - integration journeys
  - `contract-bundles.test.ts`
  - replicas, broker and storage tests
  - real-zammad tests
  - `tmp/`
  - `.claude/worktrees/`
- **`mutate`**: Targets `src/infrastructure`, `src/kernel`, `src/domain-primitives` and `src/modules/*/**`. It excludes:
  - `*.generated.ts`
  - module `index.ts` files
  - module `tests/**`
  - `bootstrap-access.ts`
  - `refresh-breached-passwords.ts`
- **`ignorePatterns`**: `tmp/**`, `dist/**`, `docs/**`, `.claude/**`.
- **`coverageAnalysis: "perTest"`**: Each mutant is run only against the tests that cover it.
- **`incremental` / `incrementalFile`**: Incremental mode is on, with state kept in a file under `tmp/reports/`.
- **`reporters`**: `html`, `clear-text`, `progress` and `json`. The HTML and JSON reports are written under `tmp/reports/mutation/`.
- **`thresholds`**: `high: 80`, `low: 60`, `break: null`.
- **Runtime tuning**: `tempDirName: tmp/stryker`, `dryRunTimeoutMinutes: 20`, `timeoutMS: 30000`, `concurrency: 4`, `maxTestRunnerReuse: 1`.

## Relationships
- `docs/understand/tactical-ddd-money.md` is linked to this file in the dependency graph. The config itself doesn't reference it. The `docs/**` entry in `ignorePatterns` means documentation is not scanned by Stryker.

## Notes
- `thresholds.break` is `null`, so a low mutation score never fails the run. The thresholds only color the report.
- Everything is written under `tmp/`, which is also excluded from tests and mutation.
- `maxTestRunnerReuse: 1` restarts the test runner after every test run, which is slower but isolates each run.
- `src/modules/*/**/*.ts` is included even though module `tests/**` and `index.ts` files are excluded. Test files are therefore not mutated.
