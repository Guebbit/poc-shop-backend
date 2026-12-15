---
source: scripts/mutation/pull-report.ts
generated_at: 2026-12-14T10:26:55.247398+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/mutation/pull-report.ts

## Purpose
CLI script (`npm run mutation:pull`) that downloads the newest merged mutation-testing report from the GitHub sweep and installs it locally. It then folds the mutation baseline from that report, the same way the sweep does, so the report and baseline cannot disagree. The user reviews the baseline diff and commits it. It requires the GitHub CLI (`gh`), logged in.

## Key elements
- `run`: promisified `execFile`. Arguments are passed as a list, never through a shell.
- `REPORT_DIRECTORY`: the directory of `REPORT_PATH`, which is where a local run writes its report. Pulled files go to the same place.
- `PULLED_FILES`: the report JSON (`mutation.json`) and the page (`index.html`). The artifact's summary file is not copied.
- `listArtifacts()`: runs `gh api repos/{owner}/{repo}/actions/artifacts?name=<REPORT_ARTIFACT>&per_page=100` and returns the parsed `artifacts` array.
- `download(runId, directory)`: runs `gh run download <id> --name <REPORT_ARTIFACT> --dir <directory>`.
- `install(artifact)`: downloads into a temp dir, creates `REPORT_DIRECTORY` if needed, copies the two files, and always removes the temp dir. It then logs which run and timestamp it pulled from.
- `foldBaseline()`: synchronously runs `npx tsx scripts/mutation/check-baseline.ts --merge --merge-dir=<REPORT_DIRECTORY>` with inherited stdio. It returns the exit status, or 2 if the status is null (killed by a signal).
- `missingMessage(reason, artifacts)`: builds an actionable error for each `MissingReason`: `none-uploaded`, `none-from-main`, and the expired case (the fall-through, which reports the newest `created_at`).
- The module-level promise chain at the bottom runs the flow: list artifacts, pick with `newestReport`, install, fold the baseline, then print a "review and commit" hint.

## Relationships
- `./baseline`: supplies `REPORT_PATH`, which fixes where the report is written.
- `./github-artifacts`: supplies the `GitHubArtifact` and `MissingReason` types, the `REPORT_ARTIFACT` name, and `newestReport`, which chooses the artifact or returns a `missing` reason.
- `tests/unit/scripts/mutation/ci/waves.test.ts`: this file has no visible direct interaction with it.

## Notes
- The script runs on import. There is no exported API and no `main()` guard.
- The baseline step is a subprocess (`check-baseline.ts` in the same directory), not an import. It uses `--merge`, not `--update`. A file the sweep could not measure keeps its recorded score, and a score is never lowered.
- Exit code 1 means no report was found, GitHub could not be reached, or any other thrown error. Otherwise the exit code is the one returned by the baseline check, which is 1 when the sweep measured a file below its baseline.
- The artifact is chosen from the newest 100 listed. `{owner}/{repo}` is resolved by `gh` from the current checkout's remote.
