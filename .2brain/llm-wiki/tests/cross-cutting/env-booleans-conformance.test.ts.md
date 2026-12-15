---
source: tests/cross-cutting/env-booleans-conformance.test.ts
source_sha256: dd0f4885d60594c4b2ad1c71ad0febd9cc39a8973fe2a6b97265039eebcf676f
context_sha256: ea7bf0ff80c6c785616ea009e2b26e6bd7a6ed769d236865b5ad4107bdc09b98
generated_at: 2026-12-14T15:24:56.592379+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/env-booleans-conformance.test.ts

## Purpose
A conformance test that runs the shared case file `shared/cases/env-booleans.cases.yaml` against `parseBooleanWord`. The same cases must be answered identically by the PHP twin's boolean parsing, so this file keeps the TypeScript implementation aligned with it.

## Key elements
- `wordCase`: a zod schema extending `caseBase` with two fields. `word` is a string. `expect` is either a boolean or the literal `'invalid'`.
- `describeCases('env-booleans', wordCase, ...)`: registers the test suite for the `env-booleans` cases. For each case it asserts that `parseBooleanWord(one.word) ?? 'invalid'` equals `one.expect`.

## Relationships
- `src/infrastructure/config/fields.ts`: provides `parseBooleanWord`, the function under test. It is imported through the `@infrastructure` alias.
- `tests/support/cases.ts`: provides `caseBase` and `describeCases`, imported through the `@tests/cases` alias. They define the shared case-loading and suite-registration mechanism.

## Notes
- `parseBooleanWord` is expected to return a nullish value when the word is not a boolean. The test maps that to the string `'invalid'` with `??`.
- The case data lives in YAML outside this file. To add or change a case, edit the YAML rather than this test.
