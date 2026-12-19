---
source: scripts/testing/report-results.ts
generated_at: 2026-12-19T10:46:03.383199+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/report-results.ts

## Purpose
A CLI script (`npm run test:report`) that reads a Jest-style JSON test report and prints what a raw log can't show: results grouped by module, the slowest suites and tests, and failures labelled by module. It only reports; it never gates a build. The frontend's copy is a declared fork of this file and is not kept in sync or checked.

## Key elements
- `REPO_ROOT`: `process.cwd()`, used instead of `__dirname` or `import.meta.url` so the file works unchanged in both CommonJS and ESM repos.
- `DEFAULT_REPORT`: the default report location, `tmp/reports/test-report.json` under the repo root, which the `test:*:report` scripts write to. The first CLI argument overrides it.
- `SLOWEST`: the number of rows in the "slowest" sections (8).
- `SuiteResult`, `Report`, `Bucket`: interfaces for the slice of the report the script reads, and for the per-bucket totals.
- `bucketOf(file)`: assigns a test file to a bucket from its path alone.
  - `src/modules/<name>/...` maps to `<name>`.
  - `tests/<layer>/...` maps to `(<layer>)`.
  - Other `src/<area>/...` maps to `(<area>)`.
  - Anything else maps to `(other)`.
- `seconds(ms)`: formats milliseconds as e.g. `1.2s`.
- `readReport(file)`: parses the JSON. If the file is missing, it prints how to produce one and exits with code 2.
- Top-level script body, in order:
  1. Aggregates suites, tests, failures and time per bucket.
  2. Prints a headline with totals and summed suite time.
  3. Prints a per-bucket table. Modules are sorted alphabetically first, then the parenthesised layer buckets.
  4. Prints the slowest suites and the slowest individual tests.
  5. Prints each failure with its bucket, file and first failure-message line, but only if there are failures.

## Relationships
No graph neighbors. It depends only on Node built-ins (`node:fs`, `node:path`) and reads a JSON report file produced by a test runner.

## Notes
- It exits 0 after a successful read, even when tests failed. The runner has already gated on the result, so a second verdict here could duplicate or contradict it.
- Suite time is the sum of per-suite durations. With parallel workers this exceeds real wall-clock time, even though the variable is named `wall`.
- A missing `startTime` or `endTime` counts as 0 ms, so a suite that crashed on import doesn't produce `NaN`.
- Layer labels start with `(`, which would sort before letters in ASCII. The sort comparator forces modules to come first.
- The report is read and the output printed at module load time. Nothing is exported.
- Only tests with `status === 'failed'` count as failures in the bucket table and the failure list.
