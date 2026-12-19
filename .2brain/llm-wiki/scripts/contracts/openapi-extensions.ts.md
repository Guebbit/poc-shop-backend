---
source: scripts/contracts/openapi-extensions.ts
source_sha256: de89edd53123c6994b7f324ed52d7e2caf99b17e19e4cb5442a080546e004bf3
context_sha256: 16cf67df3cd9dd317778c9d73710669b0415b2721b3d14c1471078f79b2dbe23
generated_at: 2026-12-19T10:40:34.282752+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/openapi-extensions.ts

## Purpose
Lets one module extend another module's open enums, `oneOf` unions and objects through its own fragment file, `src/modules/<m>/openapi.<owner>.yaml`. The fragment carries an `x-extends` map plus any schemas a union gains. The owner never names the extension, so deleting the extending module removes its additions. `<owner>` can be `root`, which targets `shared/contracts/openapi.root.yaml`. The step runs on the bundled document, like the other post-bundle steps in `./openapi-bundle`.

## Key elements
- `ExtensionFragment` is a parsed fragment with these fields:
  - `module`
  - `owner`
  - `file`
  - `extendsSchemas` (schema name to the values or schema names it appends)
  - `schemas` (the schemas the fragment adds)
- `extensionFragments(modulesRoot?, rootContract?)` scans each module directory for files matching `openapi.<owner>.yaml`.
  - It sorts the results by module and file name.
  - It skips files with no `x-extends`.
  - It validates each fragment's owner.
  - It throws on malformed fragments, missing owners, or schemas the owner doesn't declare.
- `enumSourcesOf(fragments)` merges the appended values per schema name, in fragment order. These values are the input for `withFilledEnums`.
- `checkExtensions(fragments)` returns a `Step`. It throws if an `x-extends` target is missing from the bundle. It also throws if the target is not a `oneOf` and has neither `x-enum-from` nor `x-properties-from` equal to its own name. It must run before `withFilledEnums`, which consumes the marker.
- `withExtensionSchemas(rootText, fragments, modulesRoot?)` stages each fragment schema as a `$ref` in the root text, so redocly resolves it.
  - It edits the text with the `yaml` Document API and writes it with `indent: 4` and `lineWidth: 0`.
  - It throws if the root already declares a schema with that name.
  - The `$ref` points to `../../src/modules/<module>/<file>#/components/schemas/<name>`.
- Internal helpers:
  - `readFragment`
  - `requireOwner`
  - `schemasOf`
  - `discriminatorValueOf`, which reads a variant's discriminator from `properties.<prop>.enum[0]`
- The module doc also references `withPropertyExtensions`, which handles `x-properties-from` object parts. It is outside the visible portion of the file. The same applies to the code that appends union variants and discriminator mappings.

## Relationships
- `./extends-map` supplies `parseExtendsMap` and `requireDeclared`.
- `./fragments` supplies `readOpenApiFragment`, which reads the owner's contract file to check that it declares the extended schemas.
- `./openapi-document` supplies the `OpenApiDocument` and `Step` types.
- `./openapi-bundle` is the pipeline these steps belong to.
- `../modules-on-disk` supplies `MODULES_ROOT` and `REPO_ROOT`, the default paths.
- `src/infrastructure/object-guards` supplies `isPlainObject`.
- Tests: `tests/unit/scripts/contracts/openapi-extensions.test.ts` and `authorization-bundle.test.ts`. `src/modules/notes/tests/integration/sitemap.test.ts` is also a graph neighbor.

## Notes
- An empty or comment-only fragment throws, so a module's additions are never silently dropped.
- `requireOwner` expects the owner's contract file in the owner module's directory under the modules root, or at the root contract path when the owner is `root`.
- The file notes that this approach is deliberately not OpenAPI Overlay 1.0. Overlay covers OpenAPI only, and AsyncAPI has no equivalent.
