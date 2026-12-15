---
source: tests/unit/scripts/mutation/github-artifacts.test.ts
source_sha256: 616388d04aff0ea13de4986b2a97255b3eddc3388ae42eded114c7695d6554ea
context_sha256: a730a6e8d9a9a4038f628a008463f9c215c22833a072f96dad1d5c6737c3f3bb
generated_at: 2026-12-14T16:47:23.419873+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/github-artifacts.test.ts

## Purpose
Unit tests for `newestReport` in `scripts/mutation/github-artifacts.ts`, which decides which uploaded mutation report `npm run mutation:pull` downloads. The tests use synthetic artifact lists rather than calling GitHub. The download step (`scripts/mutation/pull-report.ts`) is a thin GitHub CLI wrapper and is not covered here.

## Key elements
- `artifact(runId, createdAt, overrides)`: a local factory that builds a `GitHubArtifact`.
  - Defaults: `name` is `REPORT_ARTIFACT`, `expired` is `false`, and the branch is `main`.
  - `overrides` can set `name`, `expired`, or `branch`. The branch is mapped to `workflow_run.head_branch`, and `runId` becomes `workflow_run.id`.
- `describe('newestReport')` cases, grouped by behavior:
  - **Selection:** picks the newest `created_at` regardless of input order.
  - **Filters:** skips expired artifacts, artifacts from non-`main` branches, and artifacts with a different name (e.g. `mutation-diff`, the diff job's partial report).
  - **Missing reasons:** returns `{ missing: ... }` when nothing qualifies.
    - `none-uploaded`: the list is empty, or contains only other artifacts.
    - `none-from-main`: every report is from another branch.
    - `all-expired`: every report from `main` is expired.
- Success results are asserted with `toHaveProperty('artifact.workflow_run.id', n)`, so the result carries the chosen artifact under an `artifact` key.

## Relationships
- Imports `newestReport`, `REPORT_ARTIFACT`, and the `GitHubArtifact` type from `scripts/mutation/github-artifacts.ts`, the only module under test.

## Notes
- Precedence of missing reasons: an expired `main` report next to a fresh `feature` report yields `all-expired`, not `none-from-main`.
- Run ids double as case identifiers, so assertions check which run was chosen.
