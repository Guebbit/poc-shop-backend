---
source: scripts/mutation/pull-report.ts
generated_at: 2026-12-15T05:59:40.852951+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/pull-report.ts

## Purpose
CLI script (`npm run mutation:pull`) that downloads the newest mutation-testing sweep report from GitHub Actions and installs it locally. It then folds the baseline from that report, the same way the sweep does in CI. The report is the single source, so the baseline and report can't disagree. Requires the GitHub CLI to be logged in (`gh auth login`).

## Key elements
- `run`: `promisify(execFile)`. Arguments are passed as a list and never go through a shell.
- `REPORT_DIRECTORY`: the directory of `REPORT_PATH`, which is where a local run writes its report. Pulled files go to the same place.
- `PULLED_FILES`: the report JSON (`mutation.json`) and the HTML page (`index.html`). The rest of the artifact (its run-page summary) is not copied.
- `listArtifacts()`: runs `gh api repos/{owner}/{repo}/actions/artifacts?name=<REPORT_ARTIFACT>&per_page=100` and returns the parsed `artifacts` array.
- `download(runId, directory)`: runs `gh run download <id> --name <REPORT_ARTIFACT> --dir <directory>`.
- `install(artifact)`: downloads into a temp directory, creates `REPORT_DIRECTORY`, and copies the two files into it. The temp directory is always removed afterwards. It logs the run id and creation time.
- `foldBaseline()`: runs `npx tsx scripts/mutation/check-baseline.ts --merge --merge-dir=<REPORT_DIRECTORY>` with inherited stdio. It returns the exit code, or 2 if the status is null.
- `missingMessage(reason, artifacts)`: builds an actionable error for each `MissingReason`:
  - `none-uploaded`
  - `none-from-main`, which lists the other branches that have artifacts
  - expired artifacts, which reports the newest `created_at` and says to re-run the sweep
- The top-level promise chain does the following:
  1. List the artifacts.
  2. Pick one with `newestReport`.
  3. Install it.
  4. Fold the baseline.
  5. Set `process.exitCode`.
  6. Print a reminder to review the baseline's diff and commit it.

## Relationships
- `./baseline`: supplies `REPORT_PATH`, which determines where files are written.
- `./github-artifacts`: supplies the `GitHubArtifact` and `MissingReason` types, the `REPORT_ARTIFACT` name, and `newestReport`. `newestReport` picks the artifact or returns `{ missing: reason }`.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor. The file content shows no direct interaction with it.
- The baseline merge itself is done by a separate check script that runs as a subprocess. It is not imported.

## Notes
- `--merge` is used instead of `--update`. A file the sweep could not measure keeps its recorded score, and merging never lowers a score.
- The exit code is 1 on any failure: no artifact found, GitHub unreachable, or a download error. It is also 1 when the ratchet finds a file measured below its baseline. A signal-killed ratchet gives 2.
- The script runs on import. The chain executes at module top level, so nothing is exported.
- Only artifacts from `main` count as candidates. Whether an artifact is from `main` or expired is decided in `newestReport`, not in this file.
- The baseline is not committed automatically. The user must review the diff and commit it.
- The header comment points to the "github-sweep" section of the project's mutation-testing docs.
