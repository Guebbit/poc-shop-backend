---
source: tests/integration/persistence/search-collation.test.ts
source_sha256: d0b8beaa5d5c7497d8323e0b6b5cfb07cfdb99f88084bd4be18babc34ea55d92
context_sha256: 5f9446feb706710f0cac331be2cac5c1276721901b63944e6356be8e291a79cb
generated_at: 2026-12-14T15:46:46.903221+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/search-collation.test.ts

## Purpose
Integration tests pinning the collation rule of `search()` from the persistence repository factory: a whole-match text filter is case-blind only when the list is sorted by free text, and the page and the total always follow the same rule. It uses a scratch model so the behavior belongs to the factory rather than to any one module. The rule is documented in `docs/reference/sorting.md#the-rule`.

## Key elements
- `Probe` / `probeModel` — throwaway Mongoose model (`SearchCollationProbe`) with `name` (free text), `kind` (enum `'a'|'b'`), `code` (text filtered whole) and `at` (date).
- `probes` — repository built with `createRepository`. It uses an identity `transform`, `code` as the `exact` filter, and `name`, `kind` and `at` as sortable fields.
- `storeRow()` — inserts one row with lower-case `code: 'abc'`, so the filter `ABC` has the wrong case.
- `found(sort?, explicit?)` — runs `probes.search({ code: 'ABC', sort })` with an optional explicit sort object. It returns `[items in page, meta.totalItems]`.
- `describe('a text filter under a sort')` — the cases asserting the following outcomes:
  - Case-blind `[1, 1]`: sort `['name']`, sort `['kind', 'name']`, and explicit `{ name: 1 }`.
  - Exact `[0, 0]`: sort `['kind']`, sort `['at']`, explicit `{ at: -1 }`, and no sort.
  - `probes.count({ code: 'ABC' })` returns 0.
  - Accented `é` does not match plain `e`, even when sorted by `name`.
- `describe('the order of a text sort')` — sorting by `name` orders `apple` before `Banana`, which is case-insensitive ordering.

## Relationships
- `src/infrastructure/persistence/create-repository.ts` — the unit under test. The file imports `createRepository` and the `Wire` type, and exercises `search()` and `count()`.
- `tests/support/setup-test-db.ts` — `setupTestDb()` is called at module level to prepare the test database. The import path is the alias `@tests/setup-test-db`.

## Notes
- The first `describe` has a `beforeEach` that stores one row. The second `describe` has no `beforeEach` and creates its own rows. The file does not clean up the database itself, so isolation depends on what `setupTestDb()` does.
- An enum sort column alone gives exact matching, but an enum followed by a free-text column gives case-blind matching.
