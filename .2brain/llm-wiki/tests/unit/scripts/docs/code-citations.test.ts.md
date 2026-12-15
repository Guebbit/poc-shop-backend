---
source: tests/unit/scripts/docs/code-citations.test.ts
generated_at: 2026-12-15T06:45:36.186878+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/code-citations.test.ts

## Purpose
Unit tests for `scripts/docs/code-citations.ts`, which checks the `docs/…` links cited outside `docs/`. The tests call the same functions that `check-references.ts` calls. They run against throwaway scratch repos, so each case controls which pages and citing files exist. The file marks itself with `// citation-fixture:` because its `docs/…` strings are checker inputs, not real citations.

## Key elements
- **`describe('deadCodeCitations')`** tests `deadCodeCitations(root, files)`. It returns strings of the form `file: docs/<page>.md#anchor` for dead citations. Cases:
  - A cited page, or an anchor matching one of its headings, is accepted. Anchors can contain `—`.
  - A missing anchor is reported.
  - A page named in the `ALLOWED` list is accepted even though the tree doesn't carry it. The test uses a path under `docs/.vitepress/cache/`.
  - An untracked page is reported, including when the citation is in contract YAML such as `openapi.yaml`.
  - A tracked file deleted from disk is skipped. A citation of a deleted page is still reported.
  - URLs and peer-repo paths (`peer-repo/docs/...`) are ignored.
  - An anchor ends at a template-literal `$`, `{` or `}`.
  - Test files and `./docs/…` links in the README are swept. Results come back sorted by file path.
  - A `citation-fixture` marker exempts a file only when it is on the first line. A marker in a `src/` file or after line one does not exempt it.
- **`describe('anchorlessSeeTags')`** tests `anchorlessSeeTags(root, files)`. It returns `file:line: docs/<page>.md` entries for docblock `@see` tags that have no `#anchor`. Cases:
  - Anchored tags are left alone.
  - A `See:` line in a YAML file is ignored, because only the extension filter keeps it out.
  - The `./docs/…` form, one-line `/** @see … */` blocks, and trailing `.` or `,` punctuation are handled.
  - A file with the citation-fixture marker is skipped.
- **`track(files)`** is a helper that writes files into the scratch repo, runs `git add .`, and returns the `git ls-files` list. It stages files because `ls-files` reads the index.
- **`run`** is a promisified `execFile` used for the git commands.

## Relationships
- Imports `deadCodeCitations` and `anchorlessSeeTags` from `scripts/docs/code-citations.ts`, the code under test.
- Imports `gitEnvironment` from `scripts/docs/repo-references.ts`. It supplies the `env` for every `git init`, `git add` and `git ls-files` call in the scratch repo.
- Nothing in the file imports `scripts/git-base.ts` or references it directly.

## Notes
- The `deadCodeCitations` suite uses real `git init` repos in `os.tmpdir()`. Each is removed in `afterEach`.
- The `anchorlessSeeTags` suite needs no git. It creates plain `src/` and `tests/` directories and passes file lists directly.
- The first-line `citation-fixture` marker is what keeps this file's own dead-looking `docs/…` strings out of the real citation check.
