---
source: scripts/docs/code-citations.ts
source_sha256: dd478d981e7095219ec258b5fd86fe5063a32503e3554c63fa0072936ed9e569
context_sha256: ec1f9b3cb96c079728d5483939599e2b2ff7673f2475eb1ab37b80d8d22982f1
generated_at: 2026-12-14T10:22:02.731183+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/code-citations.ts

## Purpose
Finds dead `docs/…` links cited *outside* `docs/` (in source, tests, scripts, configs, root docs, YAML and `.env-example`). It resolves them the way `check-references.ts` resolves a page's own citations. It checks that the cited page is tracked and that any `#anchor` is a heading of that page. It does not judge wording, coverage or citation counts.

## Key elements
- `headingSlugs(markdown)` — returns the set of anchors a page's headings produce. It uses VitePress's `slugify` (`@mdit-vue/shared`) on the heading's plain text, with link targets, code ticks and emphasis marks stripped. Repeated headings get `-1`/`-2` suffixes. Explicit `{#custom-id}` is honored, and `#` lines inside ``` or ~~~ fences are ignored.
- `deadCodeCitations(root, files)` — scans every citing file and returns one `file: citation` line per dead link, in file order. A citation is dead if the page is not a tracked, existing `docs/**/*.md` file, or if its anchor is not among the page's slugs, unless `allowed(page)` accepts it. Trailing sentence punctuation is trimmed from anchors, and anchors are `decodeURIComponent`-ed before comparison. Slugs are parsed once per page and cached.
- `anchorlessSeeTags(root, files)` — for JS/TS files only, returns `file:line: page` entries for docblock `@see docs/<page>.md` tags that have no `#anchor`. It matches either a ` * @see` line or a one-line `/** @see … */`.
- Internal (not exported): `CITATION` regex, `FIXTURE_MARKER`, `isCitingFile`, `citingText`, `ANCHORLESS_SEE`.

## Relationships
- Imports `allowed` from `repo-references.ts`. Pages on its `ALLOWED` list (for example one a tier branch does not carry) are never reported as dead.
- Mirrors the citation resolution of `check-references.ts`, which handles a page's own citations within `docs/`. This file covers everything outside `docs/`.
- Exercised by `tests/unit/scripts/docs/code-citations.test.ts`. `tests/unit/scripts/docs/document-facts.test.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are also graph neighbors.

## Notes
- Citing files are tracked files under `src/`, `scripts/`, `scenarios/`, `tests/`, `docker/` or `.claude/`. Also included are root-level `.md`/`.js`/`.ts`/`.cjs`/`.mjs` files, any `.yml`/`.yaml`, and `.env-example`, `.gitignore` and `.gitattributes`. Anything under `docs/` or `.2brain/` is excluded.
- A test file whose text starts with `// citation-fixture:` opts out entirely, because its `docs/…` strings are checker inputs. The marker is honored only under `tests/`. In `src/` it is just a comment and the file's citations still count.
- Files that `git ls-files` lists but that no longer exist on disk are skipped. Deleted pages are not valid targets, so citing one counts as dead.
- `CITATION` uses a lookbehind so URLs, `../`-relative paths and a peer repo's `<dir>/docs/…` are ignored. A leading `./` is allowed.
- `anchorlessSeeTags` uses the same `citingText` filter, so fixture-marked tests are skipped there too.
