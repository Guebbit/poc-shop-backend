---
source: scripts/testing/report-results.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:01:12.198174+00:00
=======
generated_at: 2026-12-19T06:08:42.586687+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/report-results.ts

## Purpose
<<<<<<< HEAD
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
=======
A CLI script (`npm run test:report`) that reads a Jest-style JSON test report and prints a summary a raw log can't give: results grouped by module, the slowest suites and tests, and failures labelled by module. It only reads and prints the report. The header says the frontend's copy is a declared fork that is not kept in sync and not checked.

## Key elements
- `REPO_ROOT` is `process.cwd()`. It is used instead of `__dirname` or `import.meta.url` so the file works unchanged in both CommonJS and ESM repos.
- `DEFAULT_REPORT` is the default report path, `tmp/reports/test-report.json` under the repo root. This is where the `test:*:report` scripts write, according to the code comments.
- `SLOWEST` is 8, the number of rows in each "slowest" section.
- `SuiteResult`, `Report` and `Bucket` are the types. They cover only the slice of Jest's `--json` output that the script reads, plus the per-bucket totals.
- `bucketOf(file)` maps a test path to a label:
  - `src/modules/<name>/...` becomes `<name>`.
  - `tests/<layer>/...` becomes `(<layer>)`.
  - `src/<area>/...` becomes `(<area>)`.
  - Anything else becomes `(other)`.
- `seconds(ms)` formats milliseconds as `1.2s`.
- `readReport(file)` parses the JSON. If the file is missing, it prints how to produce a report and exits with code 2.
- The top-level flow runs on import and does the following:
  - It reads the report path from the first CLI argument, falling back to the default.
  - It aggregates suites, tests, failures and time per bucket.
  - It prints a headline: totals, pass/fail/pending counts, and summed suite time.
  - It prints a per-bucket table, with modules first and alphabetical, then parenthesised layer buckets.
  - It prints the slowest suites and the slowest individual tests.
  - It prints a failures list, only if there are any. Each entry has the bucket, file and first line of the failure message.

## Relationships
No graph neighbors. The script is standalone and uses only the Node built-ins `node:fs` and `node:path`.

## Notes
- Suite time is the sum of per-suite `endTime - startTime`. With parallel workers this is larger than real wall-clock time. Missing timings count as 0.
- The script never exits non-zero for test failures. The runner has already gated on them, so a second verdict here could duplicate or contradict it. The only non-zero exit is the missing-report case.
- Layer buckets are sorted after modules, because `(` sorts before letters in ASCII.
- Only `failureMessages[0]`, first line, is shown for each failure.
- Only `status === 'failed'` counts as a failure.
- The report path is resolved relative to the cwd, so run it through `npm run` from the package root.
>>>>>>> core
