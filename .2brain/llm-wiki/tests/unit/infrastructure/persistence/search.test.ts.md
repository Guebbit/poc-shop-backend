---
source: tests/unit/infrastructure/persistence/search.test.ts
source_sha256: eac83e1185cc2e6fc3101ddcb304972ba2f66e8c41fbd3616c9bafdbd22718fa
context_sha256: 231bde0e0bc6c95446a96d8361b693e27ab15e66f39c0dffeff0a19f8aa3e1da
generated_at: 2026-12-14T16:29:06.499143+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/search.test.ts

## Purpose
Jest unit tests for `readAll`, the shared pager that every `personalData.collect` export uses instead of a per-module page-size cap that silently truncated results. The tests pin down the loop's stop condition: a short page is the only signal that paging is finished.

## Key elements
- **`describe('readAll')`** with four cases, each using a `jest.fn` as the `fetchPage` callback and a `pageSize` argument:
  - **Single short page:** `[1,2,3]` with `pageSize` 10 returns all items after one call, made with page `1`.
  - **Multiple pages:** with `pageSize` 2, pages `[1,2]`, `[3,4]`, `[5]` are concatenated into `[1,2,3,4,5]`. There are three calls, with page numbers `1, 2, 3`.
  - **Empty first page:** an empty result returns `[]` after exactly one call.
  - **Exact multiple of `pageSize`:** pages `[1,2]` then `[]` with `pageSize` 2 return `[1,2]` after two calls. A full page forces one more fetch, and an empty page confirms the end.

## Relationships
- Imports `readAll` from `@infrastructure/persistence/search` (`src/infrastructure/persistence/search.ts`), the only module under test. The header comment points to that file's docblock for the reasoning behind the short-page stop condition.
- `readAll` is called as `readAll(fetchPage, pageSize)`. `fetchPage` takes a 1-based page number and returns a promise of an array.

## Notes
- Page numbers start at 1, not 0. The mocks index their page arrays with `page - 1`.
- The tests only mock `fetchPage`. They do not cover errors from `fetchPage` or the `personalData.collect` callers.
