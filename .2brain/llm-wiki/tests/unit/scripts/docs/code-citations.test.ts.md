---
source: tests/unit/scripts/docs/code-citations.test.ts
generated_at: 2026-12-14T16:42:58.912626+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/code-citations.test.ts

## Purpose
Unit tests for `scripts/docs/code-citations.ts`, which finds `docs/…` links cited from files outside `docs/`. The tests call the same functions `check-references.ts` calls, against throwaway scratch repos, so each case controls exactly which pages and citing files exist.

## Key elements
- **`describe('deadCodeCitations')`**: creates a temp git repo per test (`git init` in `mkdtemp`, removed in `afterEach`).
  - `track(files)` writes files into the repo, runs `git add .`, and returns the `git ls-files` list. This is needed because the function reads the index.
  - Cases cover:
    - A valid page, or an anchor matching a heading (e.g. `#cancel-—-the-rules`), is accepted.
    - An anchor no heading answers to is reported as `file: page#anchor`.
    - A page the function's ALLOWED list names is accepted even though it is not in the tree (the test cites a `docs/.vitepress/cache/…` path from `CLAUDE.md`).
    - Untracked pages are reported, including citations inside contract YAML (`openapi.yaml`).
    - A tracked file deleted from disk is skipped, and a citation of a deleted page is still reported.
    - URLs and peer-repo paths (`peer-repo/docs/…`) are ignored.
    - An anchor ends at a template-literal `$`, `{` or `}`.
    - Test files and `./docs/…` links in the README are swept. Results come out sorted, with README before tests.
    - The `citation-fixture:` marker exempts a file only when it is on line one of a file that is not a `src` file; elsewhere dead citations are still reported.
- **`describe('anchorlessSeeTags')`**: uses a temp dir without git, and passes explicit file lists.
  - Reports docblock `@see docs/….md` tags with no `#anchor` as `file:line: page`.
  - Leaves anchored tags alone, and ignores YAML files by extension.
  - Handles the `./docs/…` form, one-line `/** … */` blocks, and trailing `.` or `,`, which are stripped from the reported page.
  - Skips files marked as citation fixtures.

## Relationships
- `scripts/docs/code-citations.ts`: the module under test (`deadCodeCitations`, `anchorlessSeeTags`).
- `scripts/docs/repo-references.ts`: supplies `gitEnvironment()`, used as `env` for every `git` call in the scratch repo.
- `scripts/git-base.ts`: not imported here, so there is no direct interaction visible in this file.

## Notes
- The file's first line is itself a `citation-fixture:` marker. Its `docs/…` strings are checker inputs and are not meant to be validated as real citations.
- The "marker on line one" rule and the "src files still checked" rule are asserted in the case named "still reports a dead citation in a src file carrying the marker, or a marker past line one".
