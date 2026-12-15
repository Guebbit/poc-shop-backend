---
source: scripts/contracts/openapi-document.ts
source_sha256: 0d919cdff011a595de225b47baefa8e0849ef1ff62a06d996fac1204c36e100d
context_sha256: 7a9691f5d46f9de6f8aaf78ba0daa5b811f84f2b446503690d91c35292a3bad2
generated_at: 2026-12-14T10:18:41.239128+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/openapi-document.ts

## Purpose

The shared foundation for every step that edits the bundled `openapi.yaml`. It defines the document type, the list of HTTP methods an operation can sit under, one parse guard and one walk over all operations. Types and the method list come from `openapi-types`, so no step keeps its own copy of what an OpenAPI document looks like.

## Key elements

- `OpenApiDocument`: an OpenAPI 3.1 document, with the vendor extensions the bundler steps read and write. Root keys are `x-app-level-responses`, `x-app-level-headers`, `x-image-upload-types`, `x-error-codes` and `x-tagGroups`. Per-operation keys are `x-cache`, `x-module` and `x-error-codes`.
- `Step`: the type of a bundler step, `(document) => void`. A step edits the parsed document in place and never touches text. The bundler parses once, runs the steps in order, then stringifies once.
- `Operation` and `OperationEntry`: an operation object, and an operation paired with its `route` and `method`.
- `AppLevelResponse`: one entry of `x-app-level-responses`. It holds a `response` name and an `appliesTo` of `'all'`, `'requestBody'` or `'requestBodyOrBodyless'`.
- `ErrorCodeEntry`: one error-code declaration, with `status`, `description` and an optional `scope: 'app'`. `app` marks a code any operation may send. Every code without it must be listed on at least one operation's `x-error-codes`.
- `HTTP_METHODS`: the methods a path item may hold an operation under, taken from `OpenAPIV3.HttpMethods`.
- `WRITE_METHODS`: `post`, `put`, `patch` and `delete`. These are the methods a client may send a body to.
- `isHttpMethod(key)`: a type guard that tells a method key from `parameters`, `summary` and similar path-item keys.
- `parseOpenApi(bundled)`: parses YAML text. It throws `[openapi] the bundled document did not parse to an object.` if the result is not a plain object. It does no deeper validation.
- `operationsOf(document)`: flattens `paths` into `OperationEntry[]`, one per route and method that holds an operation.
- `securityOpenMethods(pathItem)`: returns the upper-case methods of a path whose operation declares `security: []`, in `HTTP_METHODS` order.

## Relationships

- The neighbors in `scripts/contracts/` (`cookie-auth`, `fill-enum`, `generate-redirect-query`, `generate-request-content-types`, `image-upload-encoding`, `openapi-bundle`, `openapi-extensions`, `permission-security`, `prune-unused`, `response-headers`) sit in the same bundler pipeline. This file supplies the shared types and helpers for those steps.
- `openapi-bundle.ts` is the bundler that parses once, runs the steps and stringifies once, as the `Step` doc describes.
- The `x-app-level-headers` and `x-image-upload-types` keys are typed `unknown` here. The step that reads each one checks it.
- Tests under `tests/unit/scripts/contracts/` cover this file directly (`openapi-document.test.ts`) and exercise the neighbors that use it (`cookie-auth`, `fill-enum`, `image-upload-encoding`, `openapi-bundle`).

## Notes

- `securityOpenMethods` counts only an explicit empty `security: []`. An operation that omits `security`, or that lists schemes (including `[{}, bearerAuth]`, meaning a guest is fine), is not treated as open.
- `parseOpenApi` casts the parsed object to `OpenApiDocument` without checking its shape. The steps that read each part check it structurally.
- `operationsOf` skips any path-item key that is not an HTTP method, so `parameters`, `summary` and `$ref` never collect responses.
- The module doc's `@see` link to the wider flow points at a doc that is not in this repository. For the fragment side of the pipeline, see `scripts/contracts/fragments.ts`.
