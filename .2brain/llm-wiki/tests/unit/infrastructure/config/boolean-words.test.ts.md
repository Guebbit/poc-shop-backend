---
source: tests/unit/infrastructure/config/boolean-words.test.ts
source_sha256: f0a69cf4bbfde18abbf8c8e9b665defedae6a6636be31711f3415492c350bbfa
context_sha256: 5806320cd536cd55fa0767bc28ff91c97c10a970bca8e8a3b9fb70f21386b4d7
generated_at: 2026-12-14T16:18:32.513927+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/boolean-words.test.ts

## Purpose
Unit tests for the boolean-word vocabulary in `src/infrastructure/config/fields.ts`. They pin down that environment variables, query strings and form fields all spell "on" and "off" the same way, and that any word outside that vocabulary is reported as "not a switch" rather than guessed.

## Key elements
- `parseBooleanWord` test suite, with four cases:
  - **On:** `'1'`, `'true'`, `'TRUE'`, `'yes'`, `'on'` and `' true '` all return `true`. This shows matching is case-insensitive and ignores surrounding whitespace.
  - **Off:** `'0'`, `'false'`, `'FALSE'`, `'no'`, `'off'` and `' 0 '` all return `false`.
  - **Not a switch:** `''`, `'  '`, `'maybe'`, `'constructor'` and `'__proto__'` are all expected to satisfy `toBeUndefined()`. This includes empty and whitespace-only input and prototype property names.
  - **Shared word lists:** every word in `TRUTHY_WORDS` parses to `true`, and every word in `FALSY_WORDS` parses to `false`.

## Relationships
- Imports `FALSY_WORDS`, `TRUTHY_WORDS` and `parseBooleanWord` from `@infrastructure/config/fields` (`src/infrastructure/config/fields.ts`), which is the only module under test.
- The last test treats the two exported word lists as the vocabulary the "config fields" share. It checks that those lists and the parser can't drift apart.

## Notes
- The `'constructor'` and `'__proto__'` cases suggest a guard against lookups that hit inherited object properties. The test only checks for `toBeUndefined()`, not how the implementation achieves it.
- The tests use Jest-style globals (`describe`, `it.each`, `expect`) with no explicit imports.
