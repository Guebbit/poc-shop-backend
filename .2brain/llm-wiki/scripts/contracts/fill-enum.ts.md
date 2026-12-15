---
source: scripts/contracts/fill-enum.ts
source_sha256: 8b7bdb1d24a08884c2b1d721894aafa1aad8b8cce44fc6c73e3ececdb934f37b
context_sha256: 0dd67ed20346922778015b22b3ca05e58f4fef03be310a2ae903b3203206ec8a
generated_at: 2026-12-14T10:15:59.881377+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/fill-enum.ts

## Purpose
Post-bundle step that fills an `enum` a contract fragment declares only by name. A schema is marked with `x-enum-from: <source>` (and optionally `x-enum-also: [...]`), and the bundler replaces the marker with values from a list that lives elsewhere, such as webhook event names taken from each module's `asyncapi.webhooks.yaml`. This avoids copying those values into the OpenAPI fragment, where they would drift.

## Key elements
- `EnumSources`: type `Readonly<Record<string, readonly string[]>>`. The lists the bundler can fill from, keyed by the name a fragment gives in `x-enum-from`.
- `withFilledEnums(document_, sources)`: the only export. It mutates the bundled document in place. It fills every placeholder, then drops the schemas that ended up with no values.
- `fillIn` (internal): a depth-first walk that finds nodes containing `x-enum-from`. It sets `enum`, deletes `x-enum-from` and `x-enum-also`, and records the names of component schemas whose enum came out empty.
- `enumFor` (internal): computes the values as written enum, then source values, then `x-enum-also`. It validates the inputs and throws errors prefixed `[openapi]`.
- `dropEmptied` / `refersTo` (internal): remove an emptied schema and every parameter whose `schema` is a `$ref` to it. They throw if anything else still references the schema.
- `isOwnName`: true only when the `x-enum-from` name equals the name of a whole `#/components/schemas/<Name>` schema. Inline enums such as `…/Foo/properties/kind` never qualify.

## Relationships
- `./openapi-bundle`: calls `withFilledEnums` on the bundled document, passing the sources object. A new source is one more entry there.
- `./openapi-document`: supplies the `OpenApiDocument` type and `HTTP_METHODS`. `dropEmptied` uses `HTTP_METHODS` to find operation-level parameters.
- `tests/unit/scripts/contracts/fill-enum.test.ts`: the unit test for this module.

## Notes
- **Write vs. append:** with no hand-written `enum`, the marker fills the enum from the source. With a hand-written `enum`, it appends: the written values come first, then the source's values, then `x-enum-also`. This is how a module extends another module's open enum via `x-extends`. A source nobody supplies appends nothing.
- **Open sets are dropped:** an unknown source whose name is the schema's own name, with no written enum, yields an empty list. The schema is then removed along with the parameters that only `$ref` it (e.g. `AuditFlag`).
- **Errors:**
  - an unknown source, unless it is the schema's own name as described above;
  - a named known source that is empty with no written enum;
  - a non-string-list `enum` or `x-enum-also`;
  - duplicate values in the final list;
  - an emptied schema still referenced by something other than a parameter.
- Parameters are filtered only when their `schema` refers to the dropped schema, at path-item level and per HTTP method.
- Nothing in this file knows any source by name.
