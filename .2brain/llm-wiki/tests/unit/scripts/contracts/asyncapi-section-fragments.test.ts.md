---
source: tests/unit/scripts/contracts/asyncapi-section-fragments.test.ts
source_sha256: 59085844f9109aa2db12200b74b922bbce445535564b3e688b081b09ba078f2b
context_sha256: 910388393c0feaf4ca18e2ec7982dd70889aae9a20827497d2e44e1c7b851b30
<<<<<<< HEAD
generated_at: 2026-12-14T16:38:10.278858+00:00
=======
generated_at: 2026-12-19T06:37:23.952311+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/asyncapi-section-fragments.test.ts

## Purpose
<<<<<<< HEAD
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
=======

Jest unit tests for `scripts/contracts/asyncapi-section-fragments.ts`. That module merges per-module AsyncAPI fragment files into a section document and rewrites OpenAPI references. The tests cover fragment discovery and ordering, `x-extends` union extension, schema reordering, validation errors, and localising `$ref`s that point at a module's `openapi.yaml`.

## Key elements

- **`withSectionFragments` suite**: The `webhooks` section calls the merge callback once per module that owns an `asyncapi.webhooks.yaml`, and returns the same document. The expected owners come from `modulesWith(MODULES_ROOT, ...)`. Other sections, such as `observability`, are left alone, and the merge callback is never called for them.
- **`sectionFragments` ordering**: Using a temp modules root, fragments are listed alphabetically by module directory.
- **"sections other than webhooks" suite**: Uses a scratch modules root containing a single module `shop` with a notifications fragment file. The fragment is written to a temp directory and is not a file in the repository. It checks that:
  - Fragments are discovered by section name, and a section nobody extends yields none.
  - The fragment is merged, and its `x-extends` names are appended to the target union's `oneOf`.
  - The extended union is moved after the variants it references, giving the order `Own, ShopPayload, Payload`.
  - A reference cycle terminates, and every schema appears exactly once.
  - Invalid `x-extends` throws, via an `it.each` table. The cases are: an unknown union, a non-map value, a non-list value, an undeclared variant, a duplicate name, and a name the union already holds.
  - Helper `mergeSchemas` simulates the bundler's merge by copying the fragment's schemas into the target.
- **`localiseOpenApiReferences` suite**:
  - It copies the referenced schema from the REST `openapi.yaml` into the fragment before its first user, once only, tagged `x-openapi-schema`, and rewrites the refs to `#/components/schemas/...`.
  - It resolves `../<module>/openapi.yaml` refs against a sibling module.
  - It does not read the REST file when nothing references it.
  - It throws when the schema is missing or itself holds a `$ref`, when the schema is an open enum (`x-enum-from`), or when the fragment declares the schema it also references.
- **Helpers**: `emptySection`, `section`, `modulesRoot`, and `restFile` build in-memory YAML documents (via `yaml`'s `parseDocument`) and temp directories. `afterEach` hooks delete the temp directories.

## Relationships

- Imports `localiseOpenApiReferences`, `sectionFragments` and `withSectionFragments` from `scripts/contracts/asyncapi-section-fragments.ts`, the module under test.
- Imports `MODULES_ROOT` and `modulesWith` from `scripts/modules-on-disk.ts`. The webhooks test uses them to compute the expected set of fragment owners from the real modules on disk.

## Notes

- The first webhooks test depends on whichever modules are installed. It compares sorted owners and does not pin a fixed list. Ordering is pinned separately in the temp-root test.
- The other tests pass an explicit modules root as the fourth argument to `withSectionFragments`, or as the second argument to `sectionFragments`. This keeps them independent of the real repository.
- `toSorted` and `replaceAll` are used, so the tests need a recent Node version.
>>>>>>> core
