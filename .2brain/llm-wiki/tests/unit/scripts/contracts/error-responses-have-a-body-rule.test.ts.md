---
source: tests/unit/scripts/contracts/error-responses-have-a-body-rule.test.ts
generated_at: 2026-12-14T16:39:34.938412+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/error-responses-have-a-body-rule.test.ts

## Purpose
Tests the `error-responses-have-a-body` Spectral rule from the shared contracts ruleset. The separate problem-JSON rule selects `.content`, so an error response that declares no body at all would escape it. This rule catches that case, and this test checks that it does.

## Key elements
- `run`: `execFile` wrapped with `promisify`, so the Spectral CLI (about a second to start) doesn't block the event loop.
- `scratch` and the `afterEach` hook: track the temp folders the test creates and remove them after each case.
- `RULESET`: path to `shared/contracts/spectral.yaml`, where the rule is defined.
- `SPECTRAL`: path to the locally installed `spectral` binary under the project's `node_modules/.bin`, the same one `npm run lint:openapi` uses.
- `bodylessFindings(responses)`: writes a minimal OpenAPI 3.1 document to a temp directory and lints it with the CLI (`--format json`). The document has one `GET /x` operation using the given `responses` YAML (indented 8 spaces) and a `Bare` component response with no body. It returns the JSON paths (dot-joined) of findings whose `code` is `error-responses-have-a-body`.
- Test cases:
  - An inline `500` with no content, plus a `404` that `$ref`s the contentless `components/responses/Bare`, are flagged. The expected paths are `components.responses.Bare` and `paths./x.get.responses.500`.
  - A `503` marked `x-not-problem: true`, a `422` with an `application/problem+json` body, and a `200` with no body produce no findings.

## Relationships
No graph neighbors. The test is self-contained and depends only on the ruleset file and the Spectral binary, both located by relative path.

## Notes
- It runs the real CLI rather than calling Spectral's API, so it needs dependencies installed.
- The exit code is ignored. Spectral exits non-zero on error-severity findings, and other rules may fire on the scratch document. The rejection's `stdout` is parsed instead.
- Spectral lints the resolved document, so a `$ref`'d contentless response is reported at its component path, not at the referencing operation.
- A successful 2xx response without content is not flagged. `x-not-problem: true` is the opt-out for deliberately empty errors.
