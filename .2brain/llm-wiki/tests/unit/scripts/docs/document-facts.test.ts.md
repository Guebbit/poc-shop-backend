---
source: tests/unit/scripts/docs/document-facts.test.ts
source_sha256: a1274512f6bcaab04f6cd235d359b786a74304f8cac1c3338bd1fb93c073594e
context_sha256: 558e2f7058fd5f1af4efbd372735f9fcf6b4b29cda20e83d370686cdf1dc6064
generated_at: 2026-12-19T12:48:25.729826+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/document-facts.test.ts

## Purpose
Unit tests for `scripts/docs/document-facts.ts`, the docs checker that reads which `npm run` scripts a page cites and whether a page's front matter is valid. The file starts with a `citation-fixture` marker comment saying the `docs/…` strings in it are checker inputs, not real citations.

## Key elements
- **`npmScriptsCited` tests**
  - Inline and fenced `npm run` commands are both read, and each script is returned once. `npm run gen:api -- --x` yields `gen:api`.
  - A prose wildcard such as `npm run test:*` loses its colon and yields `test`.
- **`missingScripts` tests**
  - Takes pages (`{ path, text }`) and a `Set` of defined script names.
  - A cited script missing from the set is reported as `{ page, problem: '`npm run gone` is not a script' }`.
  - The test title says a script may be defined "in either repo", but the test only passes one combined set.
- **`page(text, path = 'docs/build/a.md')`**: local helper that builds a page object.
- **`missingFrontMatter` tests**
  - A page with a known `type` and a non-empty known `audience` list passes. The examples use `task`, `developer` and `operator`.
  - A page with no front-matter block gets `no front-matter block (type, audience)`.
  - An unknown `type` (`essay`) gets a problem containing `` `type` must be one of ``.
  - A missing, empty or unknown `audience` (`[dev]`) gets a problem containing `` `audience` must be a non-empty list ``.
  - The home page `docs/index.md`, with `layout: home`, is skipped.

## Relationships
- Imports `npmScriptsCited`, `missingScripts` and `missingFrontMatter` from `scripts/docs/document-facts.ts`, which is the only module under test.
- The other listed neighbors (`check-references.ts`, `code-citations.ts` and the `src/` and `tests/` files) are not imported here. They are probably related through the docs-checking tooling or the citation-marker convention, but nothing in this file shows a direct interaction.

## Notes
- Findings are plain `{ page, problem }` objects. The tests match the exact `problem` text for scripts and front-matter absence. They match only a substring for the type and audience errors.
- The `audience` test loops over three bad inputs and expects the same single problem each time.
