---
source: tests/unit/scripts/contracts/error-responses-have-a-body-rule.test.ts
generated_at: 2026-12-15T06:45:11.440480+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/error-responses-have-a-body-rule.test.ts

## Purpose
Unit test for the `error-responses-have-a-body` Spectral rule. The separate problem-JSON rule selects `.content`, so an error response that declares no body at all slips past it. This rule catches that case, and the test checks it does.

## Key elements
- `run` — `execFile` wrapped with `promisify`, so the Spectral CLI doesn't block the event loop.
- `scratch` / `afterEach` — track the temp folders the test creates and delete them after each case.
- `RULESET` — path to the bundle's ruleset, `shared/contracts/spectral.yaml`, which holds the rule.
- `SPECTRAL` — path to the local Spectral binary under `node_modules/.bin`. This is the same binary `npm run lint:openapi` runs.
- `bodylessFindings(responses)` — helper that:
  - writes a minimal OpenAPI 3.1 spec to a temp folder;
  - puts the given YAML `responses` (8-space indented) under `GET /x`;
  - runs `spectral lint --format json` with the bundle ruleset;
  - returns the joined JSON paths of findings whose code is `error-responses-have-a-body`.
  
  The spec also defines a `components.responses.Bare` with only a description.
- Test cases:
  - An inline `500` with no content, and a `404` that `$ref`s the contentless `Bare` component, are both flagged. The expected paths are `components.responses.Bare` and `paths./x.get.responses.500`.
  - A `503` marked `x-not-problem: true`, a `422` with an `application/problem+json` body, and a `200` with no body produce no findings.

## Relationships
No graph neighbors. The test imports no project modules. It reaches the ruleset and the Spectral binary by relative path and runs them as a subprocess.

## Notes
- Spectral lints the resolved document, so a `$ref`'d contentless response is reported at the component's path and not at the referencing operation.
- Spectral exits non-zero when it reports error-severity findings. The helper reads `stdout` from the rejection and ignores the exit code, because other findings on the scratch document may also fail the run.
- It spawns the CLI as a subprocess, which takes about a second to start. This makes it slower than a typical unit test.
- `x-not-problem: true` is the opt-out for a deliberately empty error response. Success responses such as `200` are not checked.
