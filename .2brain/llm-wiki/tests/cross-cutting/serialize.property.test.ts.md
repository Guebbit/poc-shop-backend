---
source: tests/cross-cutting/serialize.property.test.ts
source_sha256: 5bdb896745bd53b1363395c2578fbf8288166aa8d614b66ad4dabb921337e510
context_sha256: e8d0ffa6842d1226851cc21f32ccc87f304d00018a3a045d5530a1c6618e68be
generated_at: 2026-12-14T15:29:54.930146+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/serialize.property.test.ts

## Purpose
Property-based tests (using `fast-check`) for `applySerialization` in `src/infrastructure/persistence/serialize.ts`, the single place where a stored document is turned into a wire payload. The tests assert universal guarantees (`_id` becomes `id`, `__v` is removed, `omit` keys are removed) for arbitrary document shapes. This matters because most `openapi.yaml` schemas are `additionalProperties: false`, so a leaked `_id` or `__v` is a contract violation. It also covers the raw `.lean()`/`.aggregate()` path, where Mongoose does none of this work itself.

## Key elements
- `RUN`: shared fast-check settings with a fixed seed (`20_260_809`), 300 runs, and `endOnFailure: true`, so failures replay deterministically.
- `fakeSchema()` / `buildTransform(options?)`: build a `SerializeTransform` via `applySerialization` using a stub schema (`set`, `eachPath`), so no real Mongoose schema is needed.
- `documentKey()`: arbitrary string keys, excluding `__proto__`. Spreading an object with that key would set the copy's prototype and silently lose the field, which would only produce counterexamples about the test.
- `documentLike()`: a dictionary of up to 8 keys with JSON-like values.
- `withReservedFields()`: `documentLike()` plus `_id` and `__v`.
- Properties under `describe('applySerialization — universal guarantees')`:
  - `_id` is never on the output.
  - `__v` is never on the output.
  - `_id` becomes a string `id` equal to the input.
  - `dropId: true` removes both `_id` and `id`.
  - Every `omit` key is absent.
  - Untouched keys are preserved (guards against over-dropping).
  - The same object is returned, mutated in place.
  - The transform is idempotent (with `omit: ['password']`).
  - It never throws, even for `fc.anything()` values.
  - The `after` hook runs exactly once and sees the document already stripped of `_id`.

## Relationships
- Depends only on `src/infrastructure/persistence/serialize.ts`, importing `applySerialization` and the `SerializeTransform` type. The tests exercise its options `omit`, `dropId`, and `after`.
- Comments refer to `normalize` in `@infrastructure/persistence/create-repository`, which relies on the transform returning the same object. They also refer to `tests/contract/`, which fails on contract violations. Neither is imported.

## Notes
- Absence checks use `Object.hasOwn` rather than `toHaveProperty`, because the latter walks the prototype chain and would report inherited keys like `toString` as present.
- The header says that a counterexample is written back as an explicit example with its seed in a comment.
- The `toJSON` path (where Mongoose already supplies `id` and drops `__v`) is not exercised directly. Generation over plain objects stands in for the lean/aggregate path.
