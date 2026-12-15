---
source: src/modules/account/tests/unit/code-normalization-conformance.test.ts
source_sha256: dcd1670b44cedd68be47f7821a77ff2ac872ae6afd852e99ec5e9c812e0e15c7
context_sha256: 5f14f418126a5fb6286d1ff4f79fb9a1281db24b6249789f58ca28b1f7b97c3c
generated_at: 2026-12-14T11:57:30.236566+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/code-normalization-conformance.test.ts

## Purpose
A conformance test that runs `cleanTypedCode` against a shared, language-neutral case file (`src/modules/account/cases/code-normalization.cases.yaml`). The same cases are meant to be answered identically by the PHP twin's code fields, so the two implementations stay in agreement on how a typed code is normalized before comparison.

## Key elements
- `codeCase`: a zod schema extending `caseBase` with `code` (the code as typed) and `cleaned` (what the "doors" compare).
- `describeCases('account/code-normalization', codeCase, ...)`: registers one test per case. Each asserts `cleanTypedCode(one.code)` equals `one.cleaned`.

## Relationships
- `@modules/account/two-factor` (`index.ts`): provides `cleanTypedCode`, the function under test. It is imported from the module's public entry point. Its implementation presumably lives in `typed-code.ts`, but this file doesn't show that.
- `tests/support/cases.ts` (imported as `@tests/cases`): supplies `caseBase` and `describeCases`, which define the case shape and the test-generation harness.
- `typed-code.ts`: not imported directly, so any link to it is indirect.

## Notes
- The test has no inline cases. To add or change expected behavior, edit the YAML file, which the PHP side shares.
