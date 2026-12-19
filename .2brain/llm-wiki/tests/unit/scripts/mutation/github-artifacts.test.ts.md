---
source: tests/unit/scripts/mutation/github-artifacts.test.ts
source_sha256: 7217ba436f29668b984e16a94aea48adf53d3f4dafb07bc897fd9bf44e470872
context_sha256: a730a6e8d9a9a4038f628a008463f9c215c22833a072f96dad1d5c6737c3f3bb
generated_at: 2026-12-19T12:50:03.212921+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/github-artifacts.test.ts

## Purpose
Unit tests for `newestReport` in `scripts/mutation/github-artifacts.ts`, which decides which uploaded mutation report `npm run mutation:pull` downloads. The tests run against synthetic artifact lists and never touch GitHub. The download half (`pull-report.ts`) is a thin wrapper over the GitHub CLI.

## Key elements
- `artifact(runId, createdAt, overrides)`: local factory that builds a `GitHubArtifact`. It defaults to name `REPORT_ARTIFACT`, `expired: false` and branch `main`. `overrides` can set `name`, `expired` and `branch`, and `branch` becomes `workflow_run.head_branch`.
- `describe('newestReport')` covers the default selection:
  - It picks the newest `created_at` whatever the input order.
  - It skips expired artifacts, artifacts from other branches, and artifacts with other names such as `mutation-diff`.
  - It returns `{ missing: 'none-uploaded' }` for an empty list or when only other artifacts exist.
  - It returns `{ missing: 'none-from-main' }` when every report is from another branch.
  - It returns `{ missing: 'all-expired' }` when every report from main is expired.
  - An expired main report next to a fresh feature-branch one gives `all-expired`, not `none-from-main`.
- `describe('newestReport for core')` covers the second argument, `true`:
  - With `true`, it picks the `CORE_REPORT_ARTIFACT` sweep even if the default-name artifact is newer.
  - Without `true`, it ignores the core artifact.
  - With `true` and only the default-name artifact present, it returns `none-uploaded`.

## Relationships
Imports `newestReport`, `REPORT_ARTIFACT`, `CORE_REPORT_ARTIFACT` and the `GitHubArtifact` type from `scripts/mutation/github-artifacts.ts`, the only module under test.

## Notes
- A successful result is asserted through `toHaveProperty('artifact.workflow_run.id', n)`, so the result carries the chosen artifact under an `artifact` key. Failures are `{ missing: <reason> }`.
- The run ID is the only way the test cases are told apart.
- The ordering of the missing reasons is pinned by the last default-mode test. Expiry is reported ahead of branch mismatch when both kinds of artifact exist.
