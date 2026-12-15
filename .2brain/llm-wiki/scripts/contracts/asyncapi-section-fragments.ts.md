---
source: scripts/contracts/asyncapi-section-fragments.ts
source_sha256: 8708f954de017a95f50db3b8a17b436373c703fdab26c74ee0a6ad6432c97423
context_sha256: 9b5b756da9af47eb3769ee653570e06f823605292fc738db39b2de6bd3783667
generated_at: 2026-12-14T10:14:03.441804+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/asyncapi-section-fragments.ts

## Purpose
Discovers and merges the AsyncAPI fragments that modules ship for sections they don't own: `webhooks`, `notifications` (notice payloads) and `domain-events` (backend-only). A fragment `src/modules/<m>/asyncapi.<section>.yaml` merges only into that section's document. The file lives separately so the bundler calls it once (`withSectionFragments`) and the discovery rule stays testable.

## Key elements
- **`sectionFragments(section, modulesRoot?)`**: finds every module that has `asyncapi.<section>.yaml` (via `modulesWith`) and returns absolute paths ordered alphabetically (via `orderSections`). `modulesRoot` defaults to `MODULES_ROOT` and can point at a test scratch tree.
- **`localiseOpenApiReferences(fragment, openapiFile)`**: for payload fields that `$ref` a REST schema (`./openapi.yaml#/components/schemas/X` or `../<module>/openapi.yaml#/...`), it copies the schema into the fragment's `components.schemas`, inserted just before the first schema using it. It rewrites the refs to `#/components/schemas/X` and stamps each copy with `x-openapi-schema: <name>`, which type generators read to import the type instead of redeclaring it. It edits the document in place.
  - Throws if the schema is missing, contains a `$ref`, or is an open enum (`x-enum-from`).
  - Throws if the fragment declares the same name itself.
  - Reads an `openapi.yaml` only when something references it.
- **`appendExtensions`** (internal): reads `x-extends: { <Schema>: [<Name>, ...] }` from a fragment and appends `$ref`s to the target schema's `oneOf` in the section document. This opens the owner's union to extension without the owner naming the extender. It throws on a malformed map, a target that isn't a `oneOf` in the section, a name not declared in the fragment, or a union that already holds the name.
- **`orderByReference`** (internal): reorders `components.schemas` so each schema follows the schemas it references (depth-first, cycle-safe). The Zod emitter declares in order. Schemas already in valid order keep their place.
- **`withSectionFragments(section, document, merge, modulesRoot?)`**: the entry point. It folds every module's fragment for the section into the section's document and returns the same document with the fragments' channels, messages and schemas and the `x-extends` names appended. The bundler supplies `merge`, which refuses a key two owners both declare. The visible source ends mid-function, so the exact sequencing of these steps isn't described here.

## Relationships
- `./fragments`: `readOpenApiFragment` / `OpenApiFragment` load the REST contract file that schemas are copied from.
- `./section-order`: `orderSections` sorts discovered module names.
- `./extends-map`: `parseExtendsMap` and `requireDeclared` validate `x-extends`; this is the same reader as on the OpenAPI side.
- `../modules-on-disk`: provides `MODULES_ROOT` and `modulesWith` for discovery.
- `./asyncapi-bundles` is the bundler that calls `withSectionFragments` and supplies `merge`. `./asyncapi-webhook-events` holds the webhook-event names built on this discovery.
- Tests: `asyncapi-section-fragments.test.ts` covers this file. `authorization-bundle.test.ts` and `paired-frontend-path.test.ts` are graph neighbors, and their specific interactions aren't visible here.

## Notes
- The bundle must stand alone, which is why REST schemas are copied rather than referenced as external files.
- Open enums are refused deliberately. The copy would be the owner's raw file, without the values other modules extend it with.
- Both `visit` walkers use `yaml`'s `visit`. `localiseReferencesIn` mutates `$ref` values in place.
- The file's header comment points to a design doc on module-owned webhook events. See `./fragments` for the related fragment-reading code.
