---
source: scripts/mutation/pull-report.ts
source_sha256: 3f8421ae1629c5950723d6083e139a206633dc2f08e9a0c0f2aff720f8b6744a
context_sha256: 4901c1e209daf188d904500922b225cf9689f5bea1157b74b3149187a808c5b5
generated_at: 2026-12-19T10:43:26.184010+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/pull-report.ts

## Purpose
CLI script behind `npm run mutation:pull`. It downloads the newest GitHub mutation-sweep report artifact and writes the merged mutation report and HTML page where a local run writes them. It then folds that report into the mutation baseline, as the CI sweep does, so the report stays the single source and the baseline can't disagree with it. It needs the GitHub CLI (`gh`), logged in. Pass `--core` to take core's sweep (`mutation-report-core`). Run it from a `core` checkout in that case, so the fold lands in core's baseline.

## Key elements
- `core` / `ARTIFACT`: `--core` is read from `process.argv`. `ARTIFACT` is the artifact name from `reportArtifact(core)`.
- `REPORT_DIRECTORY`: `path.dirname(REPORT_PATH)`, where the pulled files are written.
- `PULLED_FILES`: the report JSON and `index.html`. The artifact's summary file is not copied (it is for the run page only).
- `listArtifacts()`: runs `gh api repos/{owner}/{repo}/actions/artifacts?name=…&per_page=100` and returns the parsed `artifacts` array.
- `download(runId, directory)`: runs `gh run download <id> --name <artifact> --dir <dir>`.
- `install(artifact)`: downloads into a temp directory, creates `REPORT_DIRECTORY`, copies the two files, always removes the temp directory, and logs the run id and creation time.
- `foldBaseline()`: runs the baseline check script (`scripts/mutation/check-baseline.ts`) via `npx tsx` with `--merge --merge-dir=<REPORT_DIRECTORY>` and inherited stdio. It returns the exit code, or 2 if the process was killed by a signal.
- `missingMessage(reason, artifacts)`: turns a `MissingReason` into an actionable error. The reasons are `none-uploaded`, `none-from-main` and expired artifacts.
- Top-level promise chain: list, pick with `newestReport`, install, fold, set `process.exitCode`, then print a reminder to review the baseline's git diff and commit it.

## Relationships
- `baseline.ts`: supplies `REPORT_PATH`, which fixes where the report is installed.
- `github-artifacts.ts`: supplies `reportArtifact`, `newestReport`, and the `GitHubArtifact` and `MissingReason` types. This file does the I/O. The selection and "missing" logic lives there.
- `tests/unit/scripts/mutation/ci/waves.test.ts`: listed as a graph neighbor. Nothing in this file's code shows a direct interaction.

## Notes
- `gh` is called through `execFile` with an argument list, never a shell.
- The fold uses `--merge`, not `--update`. A file the sweep couldn't measure keeps its recorded score. The code comments say `--merge` never lowers a score.
- The script exits 1 if no usable artifact is found or GitHub can't be reached. After a fold it exits with the ratchet's code, which is 1 when the sweep measured a file below its baseline.
- The review-and-commit reminder prints even when the fold exits non-zero.
- Listing is capped at 100 artifacts (the endpoint's page maximum).
- The script runs on import. It has no exports and executes its chain at module load.
