---
source: tests/cross-cutting/search-regex.test.ts
source_sha256: 2f55441d249006a66531290db871ee2c7f3b336ccca8abd0bf52a84c1a6d244d
context_sha256: 231bde0e0bc6c95446a96d8361b693e27ab15e66f39c0dffeff0a19f8aa3e1da
generated_at: 2026-12-14T15:29:26.076516+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/search-regex.test.ts

## Purpose
Example-based tests for the helpers that turn client-supplied search text into MongoDB `$regex` patterns. Unescaped text reaches MongoDB's server-side regex evaluation on public, unauthenticated endpoints (`POST /products/search`, `GET /products?text=`). That allows catastrophic-backtracking denial of service, and it also causes correctness bugs such as a lone `(` producing a 500. The tests pin down escaping and control-character stripping.

## Key elements
- **`METACHARACTERS`**: the list of regex metacharacters (`. * + ? ^ $ ( ) [ ] { } | \`). It drives an `it.each` check that `escapeRegex` makes each one match itself.
- **`describe('escapeRegex')`**:
  - Ordinary text is left unchanged.
  - The catastrophic pattern `(a+)+$` becomes `\(a\+\)\+\$`. This is asserted structurally rather than by timing, to avoid flaky wall-clock checks on CI.
  - Literal text such as `50% (off)` still matches itself, and `1.5` does not match `1x5`.
- **`describe('the filters that reach MongoDB')`**:
  - `addTextFilter` escapes the pattern in every field of the `$or` clause.
  - `addRegexFilter` escapes a single field (`.*` becomes `\.\*`).
  - `undefined`, `null`, `''` and whitespace-only input add nothing to the `where` object.
- **`describe('control characters')`**: covers `toSearchPattern`.
  - It strips NUL from a term while keeping the rest (`shoes\0` becomes `shoes`).
  - A term made only of control characters (NUL, bell, backspace, escape, DEL) returns `undefined`, not `''`, because `$regex: ''` would match every document.
  - Both filter helpers drop the filter entirely when given only NUL.
  - Stripping and escaping compose: `(a+)+$\0` becomes `\(a\+\)\+\$`.

## Relationships
Imports `addRegexFilter`, `addTextFilter`, `escapeRegex` and `toSearchPattern` from `@infrastructure/persistence/search` (`src/infrastructure/persistence/search.ts`), and tests them directly with no mocks.

## Notes
- The NUL case was found by `test:fuzz` with seed `RANDOM_DATA_SEED=108919307`, as a 500 on `tag`, `category` and `text`.
- NUL stripping is deliberately separate from `escapeRegex`. A NUL is not a metacharacter. MongoDB compiles patterns as C strings and cannot hold one.
- A comment in the file says the general claim that `escapeRegex` escapes any input belongs in `search.property.test.ts`, as a generated property test. This file only holds hand-picked examples.
