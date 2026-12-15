---
source: tests/unit/infrastructure/persistence/sort.test.ts
source_sha256: 0ea1f045997d5f218d4077ae03a1daaf86a083920df4f23ba99c776fb5dd5010
context_sha256: 231bde0e0bc6c95446a96d8361b693e27ab15e66f39c0dffeff0a19f8aa3e1da
generated_at: 2026-12-14T16:29:18.193905+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/sort.test.ts

## Purpose
Unit tests for the repository half of the `sort` grammar in `@infrastructure/persistence/search`: turning a contract-validated token array into a Mongo sort via a per-collection whitelist, plus deriving the collation a sort needs. CSV splitting (the transport half, `parseFormCsvList`) is tested elsewhere, in `request.test.ts`. The file references `docs/reference/sorting.md#the-rule`.

## Key elements
- **`withTiebreaker`**: appends `_id: -1` to a sort that doesn't name `_id`. A sort already containing `_id` is returned unchanged, with its direction kept.
- **`resolveSort(tokens, whitelist?)`**: maps wire fields to columns through the whitelist. Behavior covered:
  - ascending by default, `-` prefix for descending;
  - caller order preserved;
  - the first mention of a field wins;
  - the result always ends in `_id`;
  - non-string entries, non-whitelisted fields and prototype keys (`constructor`, `__proto__`, `toString`) are dropped;
  - a bare string (e.g. an unsplit CSV), `undefined`, an all-rejected array, or a missing whitelist gives `undefined`, so the caller falls back to its default.
- **`sortOf(filter, whitelist)`**: reads the `sort` key off a filter bag and resolves it via the whitelist. Returns `undefined` when there is no sort.
- **`sortCollation(schema, sort)`**: returns `SORT_COLLATION` if any sorted path in the schema is free text (a `String` without enum). Returns `undefined` for enum-only, date, number, `_id`-only, unknown paths, or no sort.
- **Fixtures**: `sortable` (`price`, `title` → `titleColumn`, `createdAt`) and a real Mongoose `Schema` (`name`, enum `kind`, `at`, `amount`).

## Relationships
Tests the exports `resolveSort`, `sortCollation`, `SORT_COLLATION`, `sortOf` and `withTiebreaker` from `src/infrastructure/persistence/search.ts` (imported via the `@infrastructure` alias). It uses `Schema` from `mongoose` directly, with no mocks.

## Notes
- `sortCollation` checks every sorted path, not just the first: an enum followed by a text path still yields the collation.
- The last `sortCollation` test passes a minimal `{ path: () => undefined }` stand-in instead of a real schema, so the function only needs a `path` lookup.
- Rejection of unsafe tokens (`passwordHash`, prototype names) is the security-relevant behavior this suite locks down.
