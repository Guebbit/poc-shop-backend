---
source: scripts/testing/report-results.ts
generated_at: 2026-12-14T10:33:52.807903+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/report-results.ts

## Purpose
A `tsx` CLI (`npm run test:report`) that reads a Jest-style JSON test report and prints a summary a raw log can't give: results grouped by module, where the time went, and which module each failure belongs to. The frontend has a declared fork of this file that is neither kept in sync nor checked (it is not in `SHARED_FILES`).

## Key elements
- `REPO_ROOT` — `process.cwd()`. Used instead of `__dirname`/`import.meta.url` because the file is byte-identical in a CommonJS repo and an ESM repo.
- `DEFAULT_REPORT` — the default report path, `tmp/reports/test-report.json` under the repo root, where the `test:*:report` scripts write. It is a runtime output location, not a tracked file.
- `SLOWEST` — 8, the row count for the "slowest" sections.
- `SuiteResult`, `Report`, `Bucket` — types for the parts of the Jest `--json` report the script reads, and for the per-bucket totals.
- `bucketOf(file)` — maps a test path to a label:
  - `src/modules/<name>/...` becomes `<name>`.
  - `tests/<layer>/...` becomes `(<layer>)`.
  - `src/<area>/...` becomes `(<area>)`.
  - Anything else becomes `(other)`.
- `readReport(file)` — parses the JSON. If the file is missing, it prints how to produce one and exits with code 2.
- `seconds(ms)` — formats milliseconds as `1.2s`.

The script runs top to bottom on import and prints four things:
1. A headline with total, passed, failed and pending counts, plus summed suite time.
2. A per-bucket table of suites, tests, failed and time.
3. The slowest suites and slowest tests.
4. A failures list, printed only when failures exist. Each entry shows bucket, test name, file and the first line of the failure message.

## Relationships
No graph neighbors. It is a standalone script. Its input is a report file (the first CLI argument, or `DEFAULT_REPORT`), produced by the `test:*:report` npm scripts.

## Notes
- The exit code is always 0 after a successful read. The runner has already gated pass/fail, so this script never adds a second verdict. The only non-zero exit is 2, for a missing report.
- Module rows are sorted alphabetically, with the parenthesised layer buckets after them. Plain ASCII sorting would put `(` before letters.
- The "suite time" total is summed per suite, so with parallel workers it exceeds real wall-clock time (the variable is named `wall`).
- A suite with no timestamps counts as 0 ms rather than NaN.
- Only `status === 'failed'` is counted as a failure at bucket level.
- Run it with `npm run` so the working directory is the package root.
