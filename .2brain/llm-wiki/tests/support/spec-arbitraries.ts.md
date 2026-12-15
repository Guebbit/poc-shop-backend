---
source: tests/support/spec-arbitraries.ts
source_sha256: 8766cdf94d7ded5e2243df76930dc00aa6b5776c09c72538195eb5bff3af2694
context_sha256: fcb874eba57cf1307979afbd2526d3aa8da04b14094c3de27cae8a22213b40f4
generated_at: 2026-12-14T16:06:46.703097+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/spec-arbitraries.ts

## Purpose
Converts a JSON Schema node from `openapi.yaml` into a `fast-check` arbitrary for the fuzz suite. Generated values are meant to be spec-valid but hostile. They are valid so that failures are real 5xx or undocumented responses rather than expected 422s from the validator. They are hostile because they are weighted toward edge values: empty strings, numbers at `minimum`/`maximum`, emoji, RTL marks and very long strings.

## Key elements
- `arbitraryFor(schema, ids = [])` is the exported entry point. It returns `fc.constant(undefined)` for an absent or unknown schema, so such a field contributes nothing to the payload. For nullable schemas it mixes `null` in at a weight of 1 against 4 for the value. A bare `'null'` type always yields `null`.
- `HOSTILE_STRINGS` is a hand-picked list: `''`, whitespace, `'null'`, XSS and SQL injection strings, path traversal, `%00`, emoji, an RTL override, a 1000-character string, `(a+)+$` and `.*`.
- `stringArbitrary` handles strings in this order:
  - `enum` values.
  - Contract `Id` fields, which go to `idArbitrary`.
  - `format` (`email`, `date-time`, `uri`, `uri-reference`).
  - `pattern`.
  - Otherwise it draws from `HOSTILE_STRINGS` entries that fit `minLength`/`maxLength` (weight 3), or from `fc.string` (weight 1).
- `idArbitrary(ids)` draws a real seeded id at weight 3 or a fresh, well-formed 24-hex id at weight 1. It draws only fresh ids when `ids` is empty.
- `patternArbitrary` uses `fc.stringMatching`. For patterns with lookaround, which `stringMatching` cannot handle, it uses the registered sample from `pattern-samples`. If there is no sample, the field is omitted.
- `numberArbitrary` picks boundary values (`min`, `max`, `0`, `1`, and `0.1` and `99.99` for non-integers) at weight 2 and uniform draws at weight 1. Boundaries are filtered to stay in range, and `exclusiveMinimum` is respected.
- `valueArbitraryFor` dispatches on type. Arrays honour `minItems`, `maxItems` (capped at 4) and `uniqueItems`.
- `objectArbitrary` honours `required`. Optional keys may be omitted. A map with no declared properties becomes a dictionary keyed by two-letter locale tags, with at most 3 keys.
- `typeNames`, `nonNullArbitraryFor` and `NULL` are internal helpers.

## Relationships
- Imports `sampleForPattern` and `usesLookaround` from `pattern-samples.ts`.
- Imports `isContractId` from `spec-ids.ts`.
- Imports `isNullable`, `QueryParameter` and `SchemaNode` from `spec-walk.ts`. The comments name `ungeneratablePatterns()` and a keyword tripwire in `spec-walk.ts` as tests that flag unsupported or missing keywords. `tests/unit/support/spec-walk.test.ts` is its neighbouring test.
- `malformed-ids.test.ts` is where malformed ids are tested. This file deliberately generates only well-formed ids.
- The fuzz tests (`endpoints.fuzz.test.ts`, `negative.fuzz.test.ts`) and `repository.test.ts` are listed as graph neighbors. The visible content does not show how they use this file.

## Notes
- Never emit spec-invalid values. If you add a new schema keyword, honour it here rather than ignoring it, or the suite will produce 422s and still pass.
- A pattern with lookaround and no registered sample silently drops the field from the request.
- `NULL` and `typeNames` are `const` arrow functions declared after `arbitraryFor`. They are only called at runtime, so this is safe.
