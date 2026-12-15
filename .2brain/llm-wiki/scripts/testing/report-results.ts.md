---
source: scripts/testing/report-results.ts
generated_at: 2026-12-15T06:01:12.198174+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/report-results.ts

## Purpose
A CLI script (`npm run test:report`) that reads a Jest-style JSON test report and prints a per-module summary, the slowest suites and tests, and the failures grouped by module. A raw log doesn't show which module a failure belongs to or where the time went. The frontend's copy is a declared fork of this file. It is not kept in sync and `SHARED_FILES` does not list it.

## Key elements
- **`REPO_ROOT`**: `process.cwd()`. It is used instead of `__dirname` or `import.meta.url` because the same file runs in a CommonJS repo and an ESM repo.
- **`DEFAULT_REPORT`**: the default report path (`tmp/reports/test-report.json` under the cwd), where the `test:*:report` scripts write.
- **`SLOWEST`**: `8`, the number of rows in each "slowest" list.
- **`SuiteResult` / `Report`**: types for the slice of Jest's `--json` output the script reads.
- **`bucketOf(file)`**: maps a test path to a label.
  - `src/modules/<name>/…` gives `<name>`.
  - `tests/<layer>/…` gives `(layer)`.
  - Other `src/<area>/…` gives `(area)`.
  - Anything else gives `(other)`.
- **`readReport(file)`**: parses the report. If the file is missing, it prints how to produce one and exits with code 2.
- **`Bucket` / `buckets`**: per-label totals of suites, tests, failed tests and milliseconds.
- **`rows`**: the buckets sorted alphabetically, with module names before parenthesised layer labels.
- **Output sections** (the script runs top to bottom on import):
  - A headline with totals and summed suite time.
  - A module table.
  - The slowest suites.
  - The slowest tests.
  - A failures list, printed only if there are failures. It shows the bucket, file and first line of the failure message.

## Relationships
No graph neighbors. It uses only Node built-ins (`node:fs`, `node:path`). It reads a report file produced by the test runner's `*:report` scripts.

## Notes
- Usage is `npm run test:report [-- <file.json>]`. The argument is resolved against the cwd.
- The script always exits 0 once a report is read. The runner has already gated on pass/fail, and a second verdict here could disagree with it.
- The "suite time" total sums per-suite durations. With parallel workers it exceeds the real wall-clock time.
- A suite with no timings counts as 0 ms rather than NaN.
- A test counts as failed only when its `status` is `'failed'`.
- Layer labels start with `(`. The sort is custom because `(` sorts before letters in ASCII, which would put layers above modules.
