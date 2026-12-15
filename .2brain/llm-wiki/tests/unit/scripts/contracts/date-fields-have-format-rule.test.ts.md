---
source: tests/unit/scripts/contracts/date-fields-have-format-rule.test.ts
source_sha256: d324390cab5bcb8dcc5ca87525c58df32f826f31300a3f408dac43f3b11589f7
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:39:23.987895+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/date-fields-have-format-rule.test.ts

## Purpose
Tests the `date-fields-have-format` Spectral rule. The rule flags properties named `*At` or `*Date` that are bare strings, because clients and validators read those as free text. The lint is the only thing that turns that into a failure. The test runs the real Spectral CLI against small generated OpenAPI fragments and checks which paths the rule flags.

## Key elements
- `RULESET`: path to `shared/contracts/spectral.yaml`, the ruleset used to lint the bundled `openapi.yaml`.
- `SPECTRAL`: path to the local Spectral binary, the same one `npm run lint:openapi` runs.
- `run`: a promisified `execFile`, so the CLI's slow start doesn't block the event loop.
- `scratch` and the `afterEach` hook: track the temp folders each case creates and delete them after the case.
- `dateFindings(properties)`:
  - Writes a minimal OpenAPI 3.1 document to a temp file. The document has schema `A`, whose `properties` come from the argument (indented 8 spaces), and schema `B`, a `string` with `format: date-time`.
  - Runs `spectral lint --ruleset … --format json`.
  - Parses stdout and returns the JSON paths (joined with `.`) of findings whose `code` is `date-fields-have-format`.
- `describe('date-fields-have-format')` cases:
  - A bare `fooAt: { type: string }` is flagged.
  - `format: date` and `format: date-time` are accepted.
  - A non-date format such as `email` is flagged.
  - A nullable string (`type: [string, 'null']`) with no format is flagged.
  - A string beside an `allOf` containing a `$ref` is accepted, because the referenced schema owns the format.

## Relationships
No graph neighbors. It does not import any project modules. It locates the Spectral ruleset and the Spectral binary by relative path and runs the binary as a child process.

## Notes
- The CLI exits non-zero on error-severity findings. The helper catches the rejection and reads `stdout` from it, and it ignores the exit code because other findings on the scratch document may also fail the run.
- Only findings with the rule's own `code` are asserted. Unrelated findings on the fragment are filtered out.
- Each case spawns a real Spectral process, so these tests are slower than pure unit tests.
- `describe`, `it` and `afterEach` are used without imports, so they come from the test runner's globals.
