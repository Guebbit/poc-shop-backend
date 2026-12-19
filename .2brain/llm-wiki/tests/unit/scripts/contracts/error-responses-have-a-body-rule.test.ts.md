---
source: tests/unit/scripts/contracts/error-responses-have-a-body-rule.test.ts
source_sha256: 6a44546f5e77357dfdd1a4906c510c540d9b7b4d74b98610da374df4c8dbf5ff
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T12:47:52.349212+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/error-responses-have-a-body-rule.test.ts

## Purpose
Tests the `error-responses-have-a-body` Spectral rule from the bundle's ruleset. The problem-JSON rule selects `.content`, so an error response that declares no body at all slips past it. This rule catches that case, and the test checks that it does.

## Key elements
- `bodylessFindings(responses)`: builds a minimal OpenAPI 3.1 document in a temp folder. The document has one `GET /x` operation with the given `responses` YAML and a `Bare` component response that has no body. It runs the local Spectral CLI with `--format json` and returns the JSON paths (joined with `.`) of findings whose code is `error-responses-have-a-body`.
- `RULESET`: path to the bundle's `spectral.yaml` ruleset (under `shared/contracts`), where the rule is defined.
- `SPECTRAL`: path to the local Spectral binary, the same one `npm run lint:openapi` runs.
- `run`: the promisified `execFile`, so the CLI's slow start doesn't block the event loop.
- `scratch` and `afterEach`: track the temp folders and remove them after each case.
- Test cases:
  - An inline `500` with no content, and a `404` that `$ref`s the contentless `Bare` component, are both flagged. The findings are `components.responses.Bare` and `paths./x.get.responses.500`.
  - A `503` marked `x-not-problem: true`, a `422` with `application/problem+json` content, and a `200` with no body produce no findings.

## Relationships
No graph neighbors. The file is self-contained and interacts with the ruleset and the Spectral binary only by file path, not through imports.

## Notes
- Spectral lints the resolved document, so a `$ref`'d bodyless response is reported at its component path, not at the referencing response.
- Spectral exits non-zero when it reports error-severity findings. The helper reads `stdout` from the rejected promise and ignores the exit code, because other findings on the scratch document may also fail the run.
- The `responses` argument must be YAML indented by 8 spaces to fit the template.
- The tests spawn a real CLI process per case, so they are slower than typical unit tests.
- Success responses (`200`) without a body are deliberately not flagged.
