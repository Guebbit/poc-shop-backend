---
source: tests/unit/scripts/contracts/fill-enum.test.ts
source_sha256: 6a58555d436ee0c96e0b6195e0fcb30a0fb2d4645bb0e86a3ffe82cdba66a953
context_sha256: 5407f9797fb53ed522f0fb29f33e3f3209891c97fc701ff06a00b3a025802bb3
generated_at: 2026-12-14T16:39:47.230465+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/fill-enum.test.ts

## Purpose
Unit tests for `withFilledEnums`, the post-bundle step that fills a schema marked `x-enum-from` with a list that lives outside the contract. The tests use minimal hand-built OpenAPI documents and a hand-made source map, so they verify the fill rule and its refusals rather than any real webhook events that use it.

## Key elements
- `SOURCES`: the fixture source map, `{ colours: ['red', 'green'], none: [] }`.
- `bundle(schema)`: builds a document with the schema under `components.schemas.Colour` and, as a cloned copy, nested under `Holder.properties.colour`. This tests both placement sites.
- `filled(document)`: runs `withFilledEnums` in place and returns `components.schemas`.
- `withFlag(extra)`: builds a document with an open-set `Flag` schema (`x-enum-from: 'Flag'`) and a `/audit` GET with two query parameters, `actor` and a `$ref` to `Flag`. `extra` adds more component schemas.
- Test cases under `describe('withFilledEnums')`:
  - **Fill:** the source is written into `enum` wherever the placeholder sits, and the markers are removed.
  - **Extra values:** `x-enum-also` values are appended after the source's values.
  - **Written enums:** a hand-written `enum` is kept first, with the source appended after it.
  - **Own-name fallback:** if no source is supplied but `x-enum-from` equals the schema's own name, the hand-written enum is kept whole.
  - **Misspelt source:** a source name that is not the schema's own name throws `names no known source (...) and is not this schema's own name`, even beside written values.
  - **Inline enums:** the own-name case is refused on an inline enum, because only a whole component schema has a name.
  - **Open set nobody extends:**
    - The schema is dropped, along with any parameter that `$ref`s it. Other parameters are kept.
    - Supplying values for it fills it normally.
    - Dropping is refused (`cannot be dropped`) while a non-parameter, such as a property in another schema, still refers to it.
  - **No placeholder:** a document without one is left unchanged.
  - **`it.each` refusals:** an unknown source, an empty source, a duplicate between written values and the source, a non-string written enum, a repeated value from `x-enum-also`, and a non-string `x-enum-also` list.

## Relationships
- Imports `withFilledEnums` from `scripts/contracts/fill-enum.ts`, the unit under test.
- Imports the `OpenApiDocument` type from `scripts/contracts/openapi-document.ts` to type the fixtures and the `components`/`paths` assertions.
- Uses `asStub` from `tests/support/stub.ts` (imported via the `@tests/stub` alias) to cast partial literals to `OpenApiDocument`.

## Notes
- `withFilledEnums` mutates the document in place. Tests assert on the same object they passed in.
- Error assertions match message fragments with regexes, so wording changes in `fill-enum.ts` will break them.
- The `Shape` own-name cases refer to an extender that no longer exists. Per the test title, "the extender is gone".
