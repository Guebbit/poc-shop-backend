---
source: tests/cross-cutting/validation-attributes.test.ts
source_sha256: a61707b02469b8a10134dcdcc240c5e59c305e3bc8a18a594eef0230f5758e3f
context_sha256: 458939115d8603dc057f418b426c740227cbf138a40248fe5a4af449b08189f0
generated_at: 2026-12-14T15:31:21.444726+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/validation-attributes.test.ts

## Purpose

Guards the i18n validation dictionary: every property a request body can carry must have a label (`validation.attributes`) in every supported locale. Validation messages name the field (e.g. "Il campo email è obbligatorio"). A missing label falls back to a neutral phrase and reads worse. The expected field list is derived from the generated `*Body` Zod schemas, so a contract change cannot outrun the dictionary.

## Key elements

- `SHARED_QUERY_FIELDS` — `page`, `pageSize`, `text`, `since`, `until`. Query fields shared by many routes. They are labelled even though they are not `*Body` properties, so they are added to the expected set.
- `SchemaNode` — minimal interface for a JSON-Schema node: `properties`, `items`, `additionalProperties`, `anyOf`, `oneOf`, `allOf`.
- `collectNames(node, into)` — recursively collects every property name at any depth. It follows nested properties, array items, `additionalProperties` and the `anyOf`/`oneOf`/`allOf` branches.
- `bodyFields()` — iterates the exports of `@api/schemas.zod`, keeps those whose name ends in `Body`, and converts each with `z.toJSONSchema` (`io: 'input'`, `unrepresentable: 'any'`). It returns the union of their property names.
- `expected` — sorted, de-duplicated union of body fields and `SHARED_QUERY_FIELDS`.
- Tests:
  - A sanity check that `expected` is not empty or vacuous. It must have more than 100 entries when `isDeployed('orders')`, otherwise more than 40.
  - A per-locale check, via `it.each(listSupportedLocales())`. The fields missing from `validation.attributes` in that locale's dictionary must be an empty list.

## Relationships

- `src/infrastructure/i18n/index.ts` — supplies `listSupportedLocales()` and `readLocaleDictionary(locale)`, imported through the `@infrastructure/i18n` alias.
- `src/infrastructure/i18n/catalog.ts` — a graph neighbor. The test does not import it directly, so any link is indirect, through the i18n module.
- `tests/support/paths.ts` — supplies `isDeployed`, imported as `@tests/paths`. It sets the minimum field count depending on whether the `orders` (shop) module is deployed.

## Notes

- Path params are deliberately excluded. A bad id 404s before validation runs, so they use the fallback phrase.
- The lower bound of 40 applies when the shop is not deployed ("the core alone clears the lower floor"). More than half the fields belong to the shop.
- The test relies on the `*Body` naming convention. Request schemas exported without that suffix are not checked.
- The field names come from the generated schemas in `@api/schemas.zod`, and the dictionary keys checked are those under `validation.attributes`.
- Documentation: `docs/understand/i18n.md#validation-messages`.
