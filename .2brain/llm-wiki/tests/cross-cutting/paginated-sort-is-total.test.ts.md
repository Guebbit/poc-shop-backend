---
source: tests/cross-cutting/paginated-sort-is-total.test.ts
source_sha256: 8b3066d7d2fdeb2716e34b48a50e4f0f8662814ede5176919b41b845d5768b95
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:27:09.380601+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/paginated-sort-is-total.test.ts

## Purpose
A syntactic guard test asserting that every `$sort` which a `$skip` pages through ends in a unique key (`_id`/`id`), so the sort is total. Without that, documents with equal sort keys (e.g. identical `createdAt` milliseconds) can appear on two pages or on none, because the count and page queries run separately. It exists because one aggregation-based repository ignored `DEFAULT_SORT` and nothing failed. The test reads source text rather than querying a database, so it covers every pipeline in the tree, including future ones.

## Key elements
- `SOURCE_ROOT`: `REPO_ROOT/src`, the tree that is scanned.
- `UNIQUE_KEYS`: `_id` and `id`, the keys accepted as a closing tiebreaker.
- `TOTAL_SORT_CONSTANTS`: named constants known to be total (currently `DEFAULT_SORT`).
- `listSourceFiles`: recursively lists `.ts` files under a directory and skips any directory named `tests`.
- `SORT_STAGE`: regex that matches `$sort:` followed by an inline `{...}` literal, an identifier, or an `a ?? b` expression.
- `sortKeys` / `isTotal`: `sortKeys` extracts the declared keys of an inline spec. `isTotal` accepts a spec if its last key is unique, if it is a known total constant, or, for `a ?? b`, if the fallback (the right-hand side) is total.
- `pagedSortStages`: collects `$sort` stages from files that also contain `$skip`, with whitespace collapsed.
- `pagedFindSorts`: finds `.sort(NAME).skip(` chains and resolves `NAME` to an inline object literal declared with `const` in the same file. This covers `find()`-based paging such as `audit-logs`.
- Three tests:
  - No paged aggregation `$sort` may be non-total.
  - A canary that the scan finds stages exactly when `isDeployed('orders')`.
  - Every `find()` page sort constant must be total, and at least one must be found.

## Relationships
- Imports `REPO_ROOT` and `isDeployed` from `@tests/paths`, which resolves to `tests/support/paths.ts`. `REPO_ROOT` locates `src/`. `isDeployed('orders')` decides whether the canary expects any paged stages.

## Notes
- The scan is deliberately regex-based. It does not match `find().sort().skip()` in `$sort` form, which is why `pagedFindSorts` exists separately.
- `pagedFindSorts` only resolves sort constants declared in the same file as an inline literal.
- The canary tests keep an empty result from passing when the regexes have stopped matching.
- Inline sort specs are assumed to have no nesting, so the match runs to the first `}`.
- For `chosen ?? DEFAULT_SORT`, only the fallback is checked. The left side is assumed to come from a `resolveSort` that always ends on `_id`.
