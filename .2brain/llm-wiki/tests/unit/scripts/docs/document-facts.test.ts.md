---
source: tests/unit/scripts/docs/document-facts.test.ts
source_sha256: a1274512f6bcaab04f6cd235d359b786a74304f8cac1c3338bd1fb93c073594e
context_sha256: 558e2f7058fd5f1af4efbd372735f9fcf6b4b29cda20e83d370686cdf1dc6064
generated_at: 2026-12-14T16:43:11.063935+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/document-facts.test.ts

## Purpose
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
