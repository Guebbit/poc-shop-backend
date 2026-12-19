---
source: tests/unit/scripts/docs/code-citations.test.ts
generated_at: 2026-12-19T12:48:19.283261+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/code-citations.test.ts

## Purpose
Unit tests for `scripts/docs/code-citations.ts`, which finds `docs/…` links cited outside `docs/` (in code, config, README and similar files). The tests call the same functions that `check-references.ts` calls. They run against throwaway scratch repos, so each case controls exactly which pages and citing files exist.

## Key elements
- **`describe('deadCodeCitations')`** covers `deadCodeCitations(root, files)`. It returns strings of the form `file: docs/<page>.md#anchor` for dead citations. Cases:
  - A cited page, or a cited anchor that matches one of its headings, is accepted.
  - An anchor that no heading answers to is reported.
  - A page named in the module's `ALLOWED` list is accepted even if the tree doesn't carry it (the test uses a page under `docs/.vitepress/cache/`).
  - An untracked page is reported, including when the citation sits in contract YAML such as `openapi.yaml`.
  - A tracked file that was deleted from disk is skipped. A citation of a deleted page is still reported.
  - URLs and peer-repo paths such as `peer-repo/docs/…` are ignored.
  - An anchor ends at a template-literal `$`, `{` or `}`.
  - Test files and `./docs/…` links in the README are scanned, and results come out sorted by file.
  - A `// citation-fixture:` marker exempts a file only when it is on line one. A file with the marker past line one, or a `src` file with the marker on line one, still has its dead citations reported.
  - A file that marks itself `citation-fixture` on line one is not reported.
- **`track(files)`** is a helper that writes files into the scratch repo and runs `git add .`. It returns the `git ls-files` list, which is the `files` argument passed to the function under test.
- **`describe('anchorlessSeeTags')`** covers `anchorlessSeeTags(root, files)`. It returns `file:line: docs/<page>.md` for docblock `@see` tags that have no `#anchor`. Cases:
  - Anchorless tags are named, including ones followed by prose. Anchored tags are left alone.
  - A `@see` in a `.yaml` file is ignored, because only the extension filter excludes it.
  - The `./docs/…` form, a one-line `/** @see … */` block, and a tag ended by `.` or `,` are all handled. The trailing punctuation is stripped from the reported path.
  - A file with the `citation-fixture` marker is skipped.

## Relationships
- Imports `deadCodeCitations` and `anchorlessSeeTags` from `scripts/docs/code-citations.ts`. These are the functions under test.
- Imports `gitEnvironment` from `scripts/docs/repo-references.ts` and passes it as `env` to every `git` call in the scratch repo.
- `scripts/git-base.ts` is a graph neighbor, but this file doesn't import it directly.

## Notes
- The first line, `// citation-fixture: …`, marks this file as a checker fixture. The `docs/…` strings in it are inputs, not real citations, so the citation checker leaves them alone.
- `deadCodeCitations` reads the git index (`ls-files`), so `track` stages the files. The `anchorlessSeeTags` tests use plain files and no git.
- Each test creates a temp directory with `mkdtemp` and removes it in `afterEach`.
