---
source: tests/cross-cutting/contract-responses-never-null.test.ts
source_sha256: 0e8dae14c904ec5db9f93051906018ca47ba534722e5b719d709e4dc78078930
context_sha256: 8909c440ad2a5856a0d0e54e36702abef3a60f2f25fa7871b74b9c6b4d52256d
generated_at: 2026-12-14T15:23:59.982029+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/contract-responses-never-null.test.ts

## Purpose
A cross-cutting test that enforces the read side of the empty-value rule: no response schema in the bundled OpenAPI contract may admit `null`. `null` is a write-only verb ("clear this", PUT/PATCH), and a response signals "no value" by omitting the key. Request bodies are deliberately allowed to keep `'null'`; only operation responses are checked.

## Key elements
- `Node` type: a loose union (object, array, or scalar) for anything the schema walk visits.
- `resolveRef(root, ref)`: resolves an in-document JSON-pointer `$ref` (the only `$ref` form the bundle uses), decoding `~1` and `~0`.
- `admitsNull(node)`: true if a schema's `type` is `'null'` or includes `'null'` in a type list.
- `nullableSchemas(root, node, at, seen)`: recursive walk returning the paths of every schema under `node` that admits `null`. It follows each `$ref` once; the `seen` set also guards against self-referential schemas.
- `nullableInResponses()`: reads the spec, then walks the `responses` of every operation under every path, returning the nullable locations (labelled `"<method> <path>"`).
- Tests:
  - `admits null in no response schema`: expects `nullableInResponses()` to equal `[]`.
  - `still sees null in a request body, so the walk is not blind`: runs the same walk on `components.schemas.UpdateUserByIdRequest` and expects a non-empty result, as a sanity check that the walker detects nulls.

## Relationships
- Imports `readSpec` from `tests/support/spec-walk.ts` (via the `@tests/spec-walk` alias) to load the bundled contract document that is walked.

## Notes
- Because `seen` is shared across the whole `nullableInResponses()` run, each `$ref` is followed only once. A shared schema that admits `null` is reported at the first place it is reached, not at every use.
- Free-form schemas (`additionalProperties: true`) cannot be judged statically, so this test only covers what the contract declares. Per the file's header comment, those are checked elsewhere by walking real response bodies.
