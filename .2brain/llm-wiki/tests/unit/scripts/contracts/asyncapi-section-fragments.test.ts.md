---
source: tests/unit/scripts/contracts/asyncapi-section-fragments.test.ts
source_sha256: 59085844f9109aa2db12200b74b922bbce445535564b3e688b081b09ba078f2b
context_sha256: 910388393c0feaf4ca18e2ec7982dd70889aae9a20827497d2e44e1c7b851b30
generated_at: 2026-12-14T16:38:10.278858+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/asyncapi-section-fragments.test.ts

## Purpose
Jest unit tests for the AsyncAPI section-fragment helpers. These helpers let modules contribute `asyncapi.<section>.yaml` fragments to a section document, extend a section's `oneOf` unions via `x-extends`, and localise `openapi.yaml` `$ref`s into a fragment. The tests pin fragment discovery order, merge/ordering behaviour, and the validation errors raised on malformed fragments.

## Key elements
- **`withSectionFragments` tests**
  - For `webhooks`, calls the merge callback once per module owning `asyncapi.webhooks.yaml` (compared against `modulesWith(MODULES_ROOT, ...)`) and returns the same document.
  - Other sections (e.g. `observability`) trigger no merge.
  - For non-webhooks sections (e.g. `notifications`), merges the fragment and appends its `x-extends` names to the target union's `oneOf` as `$ref`s.
  - Reorders `components.schemas` so an extended union comes after the variants it references (`Own`, `ShopPayload`, `Payload`).
  - Terminates on reference cycles and keeps every schema exactly once.
  - Throws on these `x-extends` errors:
    - It names a schema with no `oneOf`.
    - It is a scalar rather than a map.
    - A value is not a list of strings.
    - A listed variant is not declared in the fragment.
    - A name is listed twice.
    - The union already holds the name.
- **`sectionFragments` tests**
  - Returns fragment files for a given section and modules root, sorted alphabetically by module directory.
  - Returns `[]` for a section nobody extends.
- **`localiseOpenApiReferences` tests**
  - Copies a referenced `openapi.yaml` schema into the fragment, placed before its first user, once.
  - Adds an `x-openapi-schema` marker.
  - Rewrites the refs to `#/components/schemas/<Name>`.
  - Resolves `../<module>/openapi.yaml` refs against a sibling module.
  - Does not read the REST file when nothing references it.
  - Throws when:
    - The schema is missing.
    - The schema holds its own `$ref`.
    - The schema is an open enum (`x-enum-from`).
    - The fragment itself declares the schema it also references.
- **Helpers**
  - `emptySection`, `section`, and `mergeSchemas` (a simplified bundler merge).
  - `modulesRoot` and `restFile` create temp-dir fixtures, which `afterEach` removes.

## Relationships
- Imports `sectionFragments`, `withSectionFragments` and `localiseOpenApiReferences` from `scripts/contracts/asyncapi-section-fragments.ts`, which is the code under test.
- Imports `MODULES_ROOT` and `modulesWith` from `scripts/modules-on-disk.ts`. The first test uses them to compute the expected webhook fragment owners from the real modules on disk.

## Notes
- The real-repo test depends on whichever modules are installed. It compares sorted callback arguments to `modulesWith(...)` and leaves ordering to the temp-dir test.
- Fixtures are YAML strings built inline, so the expected output shapes are spelled out in the assertions.
- The tests pass an explicit modules-root argument (a temp dir) to `sectionFragments` and `withSectionFragments` to isolate them from the real repository.
