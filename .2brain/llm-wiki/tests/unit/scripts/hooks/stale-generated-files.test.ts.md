---
source: tests/unit/scripts/hooks/stale-generated-files.test.ts
source_sha256: 8f43167ecbf6f93782567f010ebcf588a44e99991efbf61464cf83d11d91ba3a
context_sha256: 045d69fc63b99c099539a619989c67000c69199d76e9ba2474453bafd4e59bd7
generated_at: 2026-12-14T16:45:54.750400+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/hooks/stale-generated-files.test.ts

## Purpose
Unit tests for `staleGeneratedFiles` from `scripts/hooks/stale-generated-files.ts`, the pre-commit hook check that committed generated files are current. Each case builds a real throwaway git repository and injects a stand-in generator, so the check exercises real `git checkout-index` behavior rather than mocks.

## Key elements
- `FRESH` — the content (`'fresh\n'`) the stand-in generator writes to its committed output file.
- `repo` — path of the temp git repo, created in `beforeEach` (`git init` in an `mkdtempSync` dir) and removed in `afterEach`.
- `git(...)` — runs git in the fixture repo with `gitEnvironment()` so hook-related environment doesn't leak in.
- `regenerate(tree)` — stand-in generator: writes one committed-style fixture file (`FRESH`) and one gitignored fixture file.
- `stageGenerated(content)` — writes a `.gitignore` (ignoring the gitignored fixture file) and the committed fixture file with the given content, then stages both.
- `check()` — calls `staleGeneratedFiles({ repo, regenerate, indexEnvironment: gitEnvironment() })` and returns the stale file names.

Test cases cover:
- Stale staged content is reported by name.
- Up-to-date content yields `[]`.
- The staged content is judged, not a fresher working-tree copy.
- A generated file missing from the commit is reported.
- Gitignored outputs are not reported.
- The inspected repository is left untouched (`git diff --name-only` is empty).
- A throwing `regenerate` propagates its error rather than passing.

## Relationships
- Tests `scripts/hooks/stale-generated-files.ts` (`staleGeneratedFiles`), calling it with `repo`, `regenerate`, and `indexEnvironment` options.
- Uses `gitEnvironment` from `scripts/git-base.ts` for every git invocation and as the `indexEnvironment` passed to the check.

## Notes
- Uses global `describe`/`it`/`expect`/`beforeEach`/`afterEach` (no imports), so it relies on the test runner's globals.
- Real `git` must be available on the machine running the tests.
- The fixture file names are local to the throwaway repositories and do not exist in this repository.
