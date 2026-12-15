---
source: tests/cross-cutting/search.property.test.ts
source_sha256: 6444423d826737f1dda576e4bc3994e6c8bd13f9fa33ac00c261912490f054bb
context_sha256: 231bde0e0bc6c95446a96d8361b693e27ab15e66f39c0dffeff0a19f8aa3e1da
generated_at: 2026-12-14T15:29:39.626752+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/search.property.test.ts

## Purpose
Property-based tests (using `fast-check`) for two security-relevant pieces of `src/infrastructure/persistence/search.ts`: `escapeRegex` (a denial-of-service control that keeps user text from reaching MongoDB's `$regex` as a pattern) and `normalizePagination` (which must never yield a skip Mongo cannot use). Both are stated as properties because they are claims about every input.

## Key elements
- `RUN`: shared fast-check settings with a fixed seed (`20_260_809`), `numRuns: 300` and `endOnFailure: true`, so failures replay deterministically.
- `requestValue()`: arbitrary for anything a request could put in a pagination field (`fc.anything()`, integers, strings, `undefined`), since `page` and `pageSize` are typed `unknown`.
- `describe('escapeRegex')`:
  - The escaped output always compiles with `new RegExp`.
  - The escaped output matches its own input literally.
  - Strings built from the metacharacter alphabet match themselves but not `'literally-unrelated-text'`.
  - Alphanumeric/space text is returned unchanged.
  - Non-idempotence: escaping twice no longer matches. This is an example-based check, not a generated one.
- `describe('addTextFilter / addRegexFilter')`:
  - Every `$regex` written into a filter compiles.
  - Empty or whitespace-only input leaves `where` as `{}`.
  - `addTextFilter` produces one `$or` clause per searched field (uses `fc.pre` to skip blank text).
- `describe('normalizePagination')`:
  - For any input, `skip` is not NaN and is >= 0, `page` is >= 1, and `pageSize` is > 0.
  - `skip === (page - 1) * pageSize` for valid inputs.
  - Page 1 gives skip 0.
  - `buildPaginatedMeta(normalizePagination({}), 0).totalPages` is 0.

## Relationships
Imports `addRegexFilter`, `addTextFilter`, `buildPaginatedMeta`, `escapeRegex` and `normalizePagination` from `@infrastructure/persistence/search` (`src/infrastructure/persistence/search.ts`) and tests them directly.

## Notes
- The header comment says other example-based test files cover per-metacharacter cases, the timing assertion and a `1.5` vs `1x5` case, and advises checking them before adding a case here, since a static mutant replays the whole suite.
- The `escapeRegex` properties run the real regex engine rather than inspecting the escaped string's shape.
- The metacharacter generator builds from an array via `fc.constantFrom(...)` instead of a character-alphabet helper, because that helper's name has changed between fast-check major versions. An ESLint disable covers the spread.
- The `stringMatching` regex avoids the `i` flag because fast-check rejects it, and an ESLint disable covers that too.
- A counterexample is meant to be written back as an example test with its seed.
- The first `normalizePagination` assertion, `Number.isInteger(skip) || skip >= 0`, is weak because of the `||`. The following assertions carry the real guarantee.
