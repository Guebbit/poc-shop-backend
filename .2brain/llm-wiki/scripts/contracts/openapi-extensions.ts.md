---
source: scripts/contracts/openapi-extensions.ts
source_sha256: de89edd53123c6994b7f324ed52d7e2caf99b17e19e4cb5442a080546e004bf3
context_sha256: 16cf67df3cd9dd317778c9d73710669b0415b2721b3d14c1471078f79b2dbe23
generated_at: 2026-12-14T10:18:57.469743+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/openapi-extensions.ts

## Purpose
Lets one module extend another module's open enums, unions and objects through a fragment file of its own (`src/modules/<m>/openapi.<owner>.yaml`), without the owner naming the extension. The file discovers and validates these fragments and provides the post-bundle steps that apply them. Deleting the extending module removes its fragment, and the owner's contract falls back to its own values and variants. The owner can also be `root`, meaning the shared root contract `shared/contracts/openapi.root.yaml`.

## Key elements
- `ExtensionFragment` – the parsed fragment: `module`, `owner`, `file`, `extendsSchemas` (schema name to appended values or schema names) and `schemas` (the schemas the fragment adds).
- `extensionFragments(modulesRoot?, rootContract?)` – scans `src/modules/*/` for files named `openapi.<owner>.yaml`. It returns the fragments sorted by module and file name, and checks that each owner exists and declares every extended schema.
- `enumSourcesOf(fragments)` – merges the values each fragment appends per schema name, in fragment order. These feed `withFilledEnums`.
- `checkExtensions(fragments)` – a `Step` that throws if an `x-extends` target is missing from the bundle. It also throws if the target is not a `oneOf` and has neither `x-enum-from: <name>` nor `x-properties-from: <name>`. It must run before `withFilledEnums`, which consumes the marker.
- `withExtensionSchemas(rootText, fragments, modulesRoot?)` – adds each fragment schema to the root document as a `$ref` to the fragment file. Redocly then resolves the fragment's refs and fills its `x-enum-from`, so a bad ref fails the bundle as it would anywhere else. It throws if the root already has a schema of the same name.
- Internal helpers:
  - `readFragment` parses one file.
  - `requireOwner` validates the owner.
  - `schemasOf` gets or creates `components.schemas`.
  - `discriminatorValueOf` reads a variant's discriminator from `properties.<prop>.enum[0]`.
- The module doc also references `withPropertyExtensions`, and the visible code includes the start of a function that appends a fragment's variants to a union and its discriminator mapping. The rest of the file is not shown here.

## Relationships
- `./extends-map` supplies `parseExtendsMap` (which validates `x-extends`) and `requireDeclared`.
- `./fragments` supplies `readOpenApiFragment`, used to read the owner's contract file or the root contract.
- `./openapi-document` supplies the `OpenApiDocument` and `Step` types.
- `./openapi-bundle` is where these steps run, as post-bundle steps on the bundled document.
- `../modules-on-disk` supplies `MODULES_ROOT` and `REPO_ROOT`.
- `src/infrastructure/object-guards` supplies `isPlainObject`.
- `tests/unit/scripts/contracts/openapi-extensions.test.ts` and `authorization-bundle.test.ts` test it. The notes sitemap integration test is a related neighbor.

## Notes
- An empty or comment-only fragment throws. A mapping without `x-extends` is silently skipped as another fragment kind.
- The file name pattern is `^openapi\.([a-z][a-z0-9-]*)\.yaml$`.
- `modulesRoot` and `rootContract` are parameters so tests can use scratch trees.
- `withExtensionSchemas` rewrites the root with the `yaml` Document API (`indent: 4`, `lineWidth: 0`). The staged `$ref` points at `../../src/modules/<module>/<file>`.
- The file does not use OpenAPI Overlay 1.0, because Overlay covers OpenAPI only and would add a second tool beside the bundler's own `x-` steps.
