---
source: tests/cross-cutting/replace-patch-parity.test.ts
source_sha256: d95d4a34f445d1ca9ecc59623a07b7ae91861358fa662d3455416fce19db3d82
context_sha256: 8909c440ad2a5856a0d0e54e36702abef3a60f2f25fa7871b74b9c6b4d52256d
generated_at: 2026-12-14T15:28:38.929687+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/replace-patch-parity.test.ts

## Purpose
A Jest-style test that checks every path in the bundled OpenAPI contract that has both a PUT and a PATCH. It asserts that the two request bodies declare the same writable fields. The shared `createUpdateController` factory depends on this: a field added to one body and forgotten on the other would be valid YAML in each schema alone. Pairs are discovered by path, so there is no list to maintain.

## Key elements
- `Schema`, `Operation`, `Spec`: minimal local types covering only what the test reads (`$ref`, `allOf`, `oneOf`, `properties`, `additionalProperties`, `requestBody.content`, `paths`).
- `spec`: the bundled contract, read once via `readSpec()` and cast to `Spec`.
- `resolve(ref)`: follows a local `#/...` `$ref` through the spec. Throws `unresolvable $ref` if the pointer leads nowhere.
- `shapeOf(schema)`: returns `{ names, extra }`. It follows `$ref` and `allOf`, and collects property names with `readOnly` ones excluded. `extra` is the concatenated `additionalProperties` text from the parts and the schema itself.
- `extraOf(schema)`: turns `additionalProperties` into comparable text. A boolean becomes its string. A schema becomes its sorted property names in braces, using the non-null `oneOf` member if there is one. Descriptions are ignored, so wording that differs by design between PUT and PATCH does not count.
- `pairs`: every `[route, pathItem]` entry that has both `put` and `patch`.
- Tests:
  - A canary that `/notes/{id}` is among the pairs, so an empty sweep fails.
  - A parameterized test (`it.each(pairs)`) that compares writable names and `additionalProperties` shape for each content type that PUT and PATCH share.

## Relationships
- Imports `readSpec` from `@tests/spec-walk` (`tests/support/spec-walk.ts`) to load the bundled contract. This is the contract a client sees, which is why it is read from the bundle.

## Notes
- `application/merge-patch+json` is PATCH-only and skipped. Only content types present on both operations are compared, and at least one must be shared.
- A body that declares nothing, with no names and no extra, fails. Otherwise it would compare equal to anything.
- `required` is deliberately not compared, since PUT and PATCH are expected to differ there.
- The comparison is name-based: property types are not compared.
