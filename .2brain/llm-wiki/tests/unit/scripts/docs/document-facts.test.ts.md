---
source: tests/unit/scripts/docs/document-facts.test.ts
source_sha256: a1274512f6bcaab04f6cd235d359b786a74304f8cac1c3338bd1fb93c073594e
<<<<<<< HEAD
context_sha256: 558e2f7058fd5f1af4efbd372735f9fcf6b4b29cda20e83d370686cdf1dc6064
generated_at: 2026-12-14T16:43:11.063935+00:00
=======
context_sha256: 7c4392396a045525bd70779e5f3ba7b2459c3c5c7c93fdd1eea86e0070deb807
generated_at: 2026-12-19T06:37:58.009249+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/document-facts.test.ts

## Purpose
<<<<<<< HEAD
Unit tests for `scripts/docs/document-facts.ts`, the docs checker that determines which `npm run` scripts a documentation page cites, which of those don't exist, and which pages lack valid front matter. The tests use small in-memory page objects (`{ path, text }`) rather than real docs.

## Key elements
- **`npmScriptsCited` tests**
  - Finds commands in both inline code and fenced blocks. Each script is reported once, and arguments such as `-- --x` are dropped (`['check', 'gen:api']`).
  - A prose wildcard like `npm run test:*` is reduced to `test` (the trailing colon is dropped).
- **`missingScripts` tests**
  - Takes pages plus a `Set` of known script names. Scripts that are not in the set are reported as `{ page, problem: '`npm run gone` is not a script' }`.
  - The test name says a script defined in either repo is accepted, but the test passes a single set. The merging of the two repos' scripts is not visible here.
- **`page(text, path?)` helper** — builds a page object, with a default path under `docs/build`.
- **`missingFrontMatter` tests**
  - Accepts a page with a known `type` and a non-empty, known `audience` list.
  - A page with no front-matter block is reported as `no front-matter block (type, audience)`.
  - An unknown `type` produces a problem containing `` `type` must be one of ``.
  - A missing, empty or unknown `audience` produces a problem containing `` `audience` must be a non-empty list ``.
  - A home page (path `docs/index.md`, with `layout: home` front matter) is exempt and yields no findings.

## Relationships
- Imports `npmScriptsCited`, `missingScripts` and `missingFrontMatter` from `scripts/docs/document-facts.ts`, which is the only module under test.
- The other listed neighbors (`check-references.ts`, `code-citations.ts`, `frontend-links-assembly.ts`, and the `src/` and image-store files) are not imported here. They appear to be related only through the graph, and the content shows no direct interaction.

## Notes
- The first-line comment `citation-fixture` marks the `docs/…` strings in this file as checker inputs, not real citations. This presumably keeps the docs citation checker from treating them as references to verify.
- The sample page paths used in the tests are fictional fixtures, not files that must exist.
=======
Unit tests for `scripts/docs/document-facts.ts`. They check which `npm run` claims a docs page makes and which of them fail, and whether a docs page has valid front matter (`type`, `audience`).

## Key elements
- **`npmScriptsCited` tests**: commands are read from inline code and fenced blocks, and each script is returned once. A prose wildcard such as `npm run test:*` drops its trailing colon and gives `test`.
- **`missingScripts` tests**: given pages and a `Set` of defined script names, it returns `{ page, problem }` findings. The problem text is ``` `npm run gone` is not a script ```.
- **`page(text, path?)` helper**: builds a `{ path, text }` page. The default path is a made-up markdown path under a `docs/build` directory (fixture input only).
- **`missingFrontMatter` tests**:
  - A valid page has a known `type` and a non-empty, known `audience` list, and produces no findings.
  - A page with no front-matter block gives `no front-matter block (type, audience)`.
  - An unknown `type` gives a problem containing ``` `type` must be one of ```.
  - A missing, empty, or unknown `audience` gives a problem containing ``` `audience` must be a non-empty list ```.
  - The home page `docs/index.md` (`layout: home`) is exempt.

## Relationships
- Imports `missingFrontMatter`, `missingScripts`, and `npmScriptsCited` from `scripts/docs/document-facts.ts`, which is the only module under test.
- The other graph neighbors (`check-references.ts`, `code-citations.ts`, `frontend-links-assembly.ts`, and the `src/...` and `image-store-s3` test files) are not imported or used directly in this file.

## Notes
- The first-line `citation-fixture` comment marks the `docs/…` strings in this file as checker inputs, not real citations. This keeps the repo's docs citation checker from treating them as references.
- Tests use `describe`, `it`, and `expect` as globals, with no imports. The test runner is not named in this file.
>>>>>>> core
