---
source: tests/unit/support/spec-walk.test.ts
source_sha256: 8fbac2d0e2bb7060d2cb636f7d604fc73b4338907171faf0243094966b3c58b8
context_sha256: 5247f9c8dcd078dae0c2b2628c9f13812520aca37574f858306e8751e97591eb
generated_at: 2026-12-14T16:53:16.327256+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/spec-walk.test.ts

## Purpose
Unit tests for the spec walk (`resolveSchema`, `isNullable`, `unsupportedKeywords`, `securityRequiresAuth`) and the fuzz arbitrary builder (`arbitraryFor`), run against small purpose-written schemas. They are the fuzz suite's foundation: if `allOf` collapsed or `null` in a `type` array were ignored, the fuzz would stay green while sending nothing useful. Pinning each behavior here means a failure names the cause rather than an endpoint.

## Key elements
- `specOf(schemas)`: local helper that builds a minimal spec document (`paths: {}` plus `components.schemas`).
- `describe('resolveSchema: allOf')`:
  - A wrapped `$ref` string keeps its scalar type and pattern, plus the sibling `null` type.
  - Several parts have their `properties` and `required` lists unioned.
  - `allOf` is resolved under a property and in a map's `additionalProperties`.
- `describe('resolveSchema: null')`:
  - `oneOf [$ref, null]` folds into the referenced node with `null` added to its `type`.
  - A `oneOf` of two real variants is left unchanged.
  - A table-driven `isNullable` check covers the bare null type, a type array containing null, a plain string and `undefined`.
- `describe('unsupportedKeywords')`:
  - A 3.0 `nullable` is reported.
  - `unevaluatedProperties: false` is accepted.
  - `unevaluatedProperties` with `true` or a schema value is still reported.
- `describe('arbitraryFor')`: uses `fc.sample` to check that:
  - Nullable fields yield `null` as well as real values, and non-nullable fields never yield `null`.
  - The bare `null` type yields only `null`.
  - A nullable enum yields both `null` and enum members.
  - A resolved wrapped nullable string is drawn as a string or `null`, never an object.
  - A map of objects yields non-empty objects.
- `describe('securityRequiresAuth')`: a table covering absent or empty security (false), an optional `{}` alternative (false), and single, multiple-alternative or cookie-only required schemes (true).

## Relationships
- `tests/support/spec-walk.ts` (imported as `@tests/spec-walk`): supplies `isNullable`, `resolveSchema`, `securityRequiresAuth`, `unsupportedKeywords` and the `SchemaNode` type under test.
- `tests/support/spec-arbitraries.ts` (imported as `@tests/spec-arbitraries`): supplies `arbitraryFor`, the fast-check arbitrary builder under test.
- `tests/support/stub.ts` (imported as `@tests/stub`): supplies `asStub`, used to cast schemas with keywords that `SchemaNode` does not allow.

## Notes
- The `asStub<SchemaNode>` casts in the `unsupportedKeywords` tests are deliberate. `SchemaNode` no longer has `nullable`, and the `unevaluatedProperties` cases pass values outside its type.
- The `arbitraryFor` tests are probabilistic, based on sampling 400 or fewer draws.
