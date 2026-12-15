---
source: tests/unit/scripts/contracts/openapi-extensions.test.ts
source_sha256: 37da12f9ae125b2680eb97af7b26b93e22c969cee065a9a5f1e547c6c74dfc7d
context_sha256: 4e800af266d6643545ba0ad7b2ea6ac32147fdd3c32955c34bcb6168eee40a6e
generated_at: 2026-12-14T16:40:45.806278+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/openapi-extensions.test.ts

## Purpose
Unit tests for `scripts/contracts/openapi-extensions`, a module that lets one module extend another module's enums and unions through a fragment file of its own. The tests use scratch module trees in the OS temp dir and a minimal in-memory bundle. They check the merge rule and the cases where it refuses, not the modules that use it today.

## Key elements
- **`modulesWith(files)`**: creates a temp `src/modules` tree. It always includes an owner module's contract file and adds the given `<module>/<file>` texts. Each root is recorded and removed in `afterEach`.
- **Fixtures**:
  - `OWNER`: the owner contract, with `Kind` (an enum marked `x-enum-from`) and `Notice` (an empty `oneOf`).
  - `VARIANT`: a `ShopNotice` schema.
  - `FRAGMENT`: a shop-style owner fragment with `x-extends` for `Kind` and `Notice`.
  - `bundle()`: an `OpenApiDocument` stub (built with `asStub`) holding an open enum and a discriminated union.
  - `partsBundle()`: a stub with `Answer`, `AnswerA` and `AnswerB`.
- **`fragmentsOf(text)` and `run(text, document)`**: `fragmentsOf` finds the fragments in a one-file tree. `run` applies `withUnionExtensions` to a bundle and returns its schemas.
- **Test groups**, one per export of the module under test:
  - `extensionFragments`:
    - Picks up only `openapi.<owner>.yaml` files that carry `x-extends`.
    - Refuses empty or comment-only fragments, a malformed `x-extends`, an owner with no contract, and a schema the owner doesn't declare.
  - `enumSourcesOf`: joins values that several fragments append to the same schema, in fragment order.
  - `checkExtensions`: refuses a target that is missing, or that has neither `oneOf` nor `x-enum-from`.
  - `withExtensionSchemas`: adds each fragment schema to the root as a `$ref` to its staged file, leaves the root untouched when there are no fragments, and refuses a name the root already declares.
  - `withUnionExtensions`:
    - Appends variants to `oneOf`.
    - Maps each variant under its discriminator value, read from the union's own `propertyName`.
    - Moves the fragment's schemas to the end of the schema list.
    - Leaves enum keys alone.
    - Refuses an undeclared variant, a missing discriminator value, or a duplicated one.
  - `withPropertyExtensions`: this group starts at the end of the visible content. It uses `partsBundle()`, a `partB` helper and a `ROOT_CONTRACT` for an `Answer` schema that opens itself with `x-properties-from`.

## Relationships
- Imports `checkExtensions`, `enumSourcesOf`, `extensionFragments`, `withExtensionSchemas`, `withPropertyExtensions` and `withUnionExtensions` from `scripts/contracts/openapi-extensions.ts`, the module under test.
- Uses the `OpenApiDocument` type from `scripts/contracts/openapi-document.ts` to type the bundle stubs.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to build partial documents and to reach into them.
- `scripts/contracts/build-bundles.ts` is not imported in the visible content.

## Notes
- The expected staged `$ref` points at the shop module's fragment file, relative to the staging location, followed by `#/components/schemas/ShopNotice`.
- Fragments are discovered by filename pattern `openapi.<owner>.yaml`. Other `openapi.*` files, such as a browser-events fragment or the module's plain contract, are skipped.
- An empty fragment is an error, not a skip.
- Applying a union extension to a target that has no `oneOf` does nothing. Enum keys are left to a separate enum fill step.
