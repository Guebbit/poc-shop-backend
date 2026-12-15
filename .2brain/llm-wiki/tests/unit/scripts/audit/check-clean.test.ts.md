---
source: tests/unit/scripts/audit/check-clean.test.ts
source_sha256: 71dd9076060cd93d380ea87b593402c03a0eacbb9016d300ccad89f1998970db
context_sha256: dd4508e844a4e74d2de19c944ddff21cb1812e19841b8f9581b406631ddef171
generated_at: 2026-12-14T16:37:05.610319+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/audit/check-clean.test.ts

## Purpose
Unit tests for `scripts/audit/check-clean.ts`, the tripwire that detects whether an audit run wrote anything outside its own report folder. Each case builds a real temporary git repo, so the git state being compared (status, refs, HEAD, stash, ignored files) is genuine rather than mocked.

## Key elements
- `RUN` — the run folder under test (`tmp/reports/audit-2026-01-01-0000/spec-drift`), relative to the repo root.
- `git(...args)` — runs git in the temp repo with a fixed user identity and `gitEnvironment()`, output silenced.
- `write(file, text)` — writes a file in the temp repo, creating parent directories.
- `reportAfter(change)` — takes `snapshotRepo`, runs `change`, takes another snapshot, and returns `diffSnapshots(before, after, RUN)` rows.
- `beforeEach`/`afterEach` — create a temp repo on `main` with one initial commit containing a tracked text file and a `.gitignore` covering `tmp/`, `openapi.yaml`, `*.generated.ts`, `node_modules/`; remove it afterward.
- Test cases cover these outcomes:
  - **No report:** no change, or a write inside the run folder.
  - **Flagged:** edits to tracked files, new untracked files, new branches (`refs/heads/sneaky`), new commits (row starts with `+ head:`), stashes (row starts with `+ stash:`), and rewrites of gitignored generated outputs (`openapi.yaml` and a `*.generated.ts` file under `src`).
  - **Flagged (repeat edits):** a second edit to an already-dirty tracked file, or to an untracked file.
  - **Flagged (other run folders):** changes to another run folder under the report root.
  - **Not flagged:** changes inside other ignored folders such as `node_modules`.
  - **`snapshotFile`:** its result differs for the same run name under two repos with the same directory name (`/be/slot-4` vs `/fe/slot-4`).

## Relationships
- Imports `snapshotRepo`, `diffSnapshots`, and `snapshotFile` from `scripts/audit/check-clean.ts`, the unit under test.
- Imports `gitEnvironment` from `scripts/git-base.ts` so test git calls run with the same sanitized environment as the scripts.

## Notes
- Tests rely on the global `beforeEach`/`afterEach`/`describe`/`it`/`expect` (no imports), so a test runner with injected globals is assumed.
- Rows are matched loosely (substring or prefix checks), so the exact row formatting beyond `+ head:` and `+ stash:` is not pinned down.
