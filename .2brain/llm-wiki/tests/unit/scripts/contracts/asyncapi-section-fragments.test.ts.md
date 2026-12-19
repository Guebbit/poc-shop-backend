---
source: tests/unit/scripts/contracts/asyncapi-section-fragments.test.ts
source_sha256: 59085844f9109aa2db12200b74b922bbce445535564b3e688b081b09ba078f2b
context_sha256: 910388393c0feaf4ca18e2ec7982dd70889aae9a20827497d2e44e1c7b851b30
generated_at: 2026-12-19T12:47:14.229839+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/asyncapi-section-fragments.test.ts

## Purpose

Jest unit tests for `scripts/contracts/asyncapi-section-fragments.ts`. That module merges per-module AsyncAPI fragment files into a section document and rewrites OpenAPI references inside fragments. The tests cover which fragments are discovered, how they are merged and ordered, how `x-extends` unions are extended, and how REST schema references are copied locally. They also cover the error cases the module rejects.

## Key elements

- **`withSectionFragments` (webhooks)**: calls the injected `merge` callback once per module that owns an `asyncapi.webhooks.yaml`. It returns the same document it was given. The test compares against `modulesWith(MODULES_ROOT, 'asyncapi.webhooks.yaml')` from the real modules on disk. Any other section, such as `observability`, triggers no merge.
- **`sectionFragments`**: returns the fragment paths for a section, ordered alphabetically by module directory. It returns an empty list for a section nobody extends. Tests use temp directories under `os.tmpdir()`.
- **`sections other than webhooks`**: uses a scratch modules root with an `asyncapi.notifications.yaml` fragment in module `shop`. It checks that:
  - `x-extends` names are appended to the target union's `oneOf`.
  - An extended union is moved after the variants it now references (`Own`, `ShopPayload`, `Payload`).
  - A reference cycle does not loop, and every schema appears once.
  - Bad `x-extends` values are rejected: a scalar map, a non-list value, an undeclared variant, a duplicate name, a name the union already holds, and a key that is not a `oneOf` in the section.
- **`mergeSchemas`**: a test helper that stands in for the bundler's merge. It copies the fragment's `components.schemas` into the target.
- **`localiseOpenApiReferences`**:
  - Copies the referenced REST schema into the fragment before its first user, once only.
  - Tags the copy with `x-openapi-schema` and rewrites the refs to `#/components/schemas/<Name>`.
  - Resolves `../<module>/openapi.yaml` references against a sibling module's REST file.
  - Does not read the REST file when nothing references it.
  - Refuses a missing schema, a schema that holds its own `$ref`, an open enum (`x-enum-from`), and a fragment that declares the schema it also references.
- **Helpers `emptySection`, `section`, `modulesRoot`, `restFile`**: build YAML `Document`s (via `yaml`'s `parseDocument`) and temp fixtures. `afterEach` hooks remove the temp directories.

## Relationships

- Imports `localiseOpenApiReferences`, `sectionFragments` and `withSectionFragments` from `scripts/contracts/asyncapi-section-fragments.ts`. That is the module under test.
- Imports `MODULES_ROOT` and `modulesWith` from `scripts/modules-on-disk.ts`. The first webhooks test uses them to work out which modules should be merged from the real repository.

## Notes

- The first webhooks test depends on the modules actually installed. It checks that each owner is merged exactly once, not a fixed list. Ordering is tested separately with a synthetic root.
- Most tests pass a scratch modules root as the fourth argument of `withSectionFragments` or the second of `sectionFragments`, so they are isolated from the real tree.
- `toSorted` and `replaceAll` are used, so the test needs a recent Node version.
