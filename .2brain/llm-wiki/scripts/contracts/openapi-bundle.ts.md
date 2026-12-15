---
source: scripts/contracts/openapi-bundle.ts
source_sha256: fc3d75ceb70f3622c54fa4da279fd6afb4a7cac16769dde72e6172917e4df9b7
context_sha256: 1f90e8e2005e24a3525fc4ccefe8ff89147a159f43c876e9dc217baeb0d4ea8f
generated_at: 2026-12-14T10:18:24.451352+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/openapi-bundle.ts

## Purpose
Builds `openapi.yaml`, the REST contract, from one standalone OpenAPI document per module (`src/modules/<name>/openapi.yaml`) plus a shared root (`shared/contracts/openapi.root.yaml`). It uses `redocly bundle` instead of concatenation. The bundle is parsed once, edited in place by an ordered list of `Step`s (`(document) => void`), and stringified once. No step touches text.

## Key elements
- `MODULE_SECTIONS`: module folders that ship an `openapi.yaml`, discovered from disk via `modulesWith`, alphabetical.
- `SECTION_ORDER` / `SectionName`: `'system'` followed by `MODULE_SECTIONS`. `system` has no folder because `GET /` lives in the root document.
- `moduleSpec(section)`: path to a module's `openapi.yaml`.
- `sectionPaths(section)`: the paths a section declares, in declaration order. For `system` it reads the root fragment's `paths`. For modules it uses a textual regex (`PATH_LINE`, four-space-indented keys) on the module file.
- `withAppLevelResponses`: a `Step`. It merges the root's `x-app-level-responses` into every operation, never overwriting a response the operation already declares. It throws if the key is missing, and deletes the key afterwards.
- `withVersionedResources`: a `Step`. It applies each path item's `x-versioned: [methods]` marker:
  - `get` and `patch` get an `ETag` header on the inline `200`.
  - `post` gets `ETag` and `Content-Location` on its inline 2xx responses.
  - `put`, `patch` and `delete` get the `If-Match` parameter and a `412`.
  - It throws if a marker names an undeclared method, or if a needed response is a `$ref` or absent.
  - The marker stays in the published contract.
- Internal helpers: `appliesToOperation`, `withDefaults`, `withEtagHeader`, `withAnswerHeaders`, `withIfMatch`.

## Relationships
- Imports step implementations from sibling files: `cookie-auth`, `permission-security`, `image-upload-encoding`, `fill-enum`, `openapi-extensions`, `response-headers`, `personal-data-assembly` and `prune-unused`. It also uses `asyncapi-webhook-events` (`webhookEventNames`). The visible part of the file doesn't show how these are wired into `bundleSteps`.
- `root-assembly` (`assembleRoot`, `readModuleFragments`) adds every module's paths and tags to the root before redocly runs.
- `openapi-document` supplies the types (`Step`, `Operation`, `OperationEntry`, `AppLevelResponse`, ...) and helpers (`operationsOf`, `isHttpMethod`, `parseOpenApi`, `WRITE_METHODS`).
- `fragments` supplies `readOpenApiFragment`, used to read the root paths.
- `bundle-kinds` supplies the `CompiledBundle` type.
- `../modules-on-disk` supplies `REPO_ROOT`, `MODULES_ROOT` and `modulesWith`.
- `bundle-registry` and `client-collections-bundle` are graph neighbors. The visible part of the file shows no direct use of either. The `SECTION_ORDER` doc says client collections group paths by section, so they likely consume `sectionPaths` and `SECTION_ORDER`.

## Notes
- Steps run on the bundled document because `$ref`s are already resolved and each operation appears once.
- `withAppLevelResponses` only fills gaps. A route's own `429`, say, wins over the global default.
- `requestBodyOrBodyless` app-level responses apply to all write methods (`POST`, `PUT`, `PATCH`, `DELETE`), even those with no declared body, because the body guard can still answer 415.
- An `x-versioned` operation needs an inline response. A `$ref` response cannot take headers (siblings of `$ref` are ignored), so it throws.
- Cross-module shared schemas belong in the root and are reached by `$ref`, never by relying on concatenation order.
