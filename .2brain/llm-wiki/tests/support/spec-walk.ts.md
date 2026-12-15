---
source: tests/support/spec-walk.ts
source_sha256: 19d2319393658e39448a8d8d6f66803592a98bb92cb2cdd9533cbb0203a06cb3
context_sha256: 07957eab4189f3b2ef2561b5e2f8424a0007813204bd28533c36ab80f5761c75
generated_at: 2026-12-14T16:07:02.364681+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/spec-walk.ts

## Purpose
Enumerates every operation declared in `openapi.yaml` so spec-driven tests derive their endpoint list from the spec instead of a hand-maintained list. Adding a route to the spec gets it covered on the next run. It is deliberately a small OpenAPI reader, not a general library. It resolves `$ref`, request bodies, path and query parameters, and auth requirements. A vocabulary tripwire (`assertSpecVocabulary`) fails the suite if the spec starts using a keyword the walk silently ignores.

## Key elements
- `HttpMethod` – union of `get | post | put | patch | delete`. The private `METHODS` array lists the same verbs for scanning path items.
- `SchemaNode` – the JSON Schema subset the repo's spec uses. It covers 3.1 array `type`, `format`, `enum`, numeric, string and array bounds, `pattern`, `required`, `properties`, `items`, `additionalProperties`, `oneOf`/`anyOf`/`allOf` and `$ref`.
- `Operation` – one resolved endpoint with these fields:
  - `path`, `method` and `operationId`
  - `pathParameters` and `pathParameterSchemas`
  - `queryParameters`
  - `requiredHeaders`
  - `bodySchema` and `mergePatchSchema`
  - `isMultipart`
  - `requiresAuth`
- `QueryParameter` – a query parameter with `name`, `required` and a resolved `schema`.
- `readSpec()` – parses `openapi.yaml` (resolved relative to the repo root) once and caches it, since the document is about 120 KB.
- `resolveSchema(schema, spec?, seen?)` – resolves `$ref`, folds `allOf` and folds the nullable `oneOf: [X, {type:'null'}]` form. It recurses into `properties`, `items` and `additionalProperties`. A `seen` set guards against self-referential schemas, which resolve to `{ type: 'object' }`.
- `isNullable(node)` – true when a resolved node's `type` is or includes `'null'`.
- Internal helpers:
  - `mergeAllOf` – sibling keywords override the parts. Among parts the last scalar wins, `properties` are merged and `required` is unioned.
  - `foldNullUnion`
  - `parametersIn` – resolves parameter `$ref`s and filters by location (`query`, `path` or `header`).
- `SpecDocument`, `ParameterObject` and `ResponseObject` – internal types for the spec slice the walk reads. They cover `paths`, `x-error-codes` and `components` (schemas, parameters, headers and responses).

## Relationships
- It imports `sampleForPattern` and `usesLookaround` from `./pattern-samples`, which handle `pattern` constraints.
- Its neighbors are the contract, cross-cutting, fuzz and integration tests, plus `etag-answers.ts` and `response-contract.ts` in `tests/support`. Their links to this file come from the dependency graph. They are presumably consumers of the enumerated operations and resolved schemas, though the visible portion of the file doesn't show how each one uses it.

## Notes
- Do not extend it to handle hard OpenAPI features such as `discriminator`, callbacks or links. The file's own guidance is to use a real tool for those.
- Multipart operations are flagged with `isMultipart` and are skipped by the fuzzer.
- Own sibling keywords win over `allOf` parts. The spec relies on this, putting `type: string` beside an `allOf: [$ref]` wrapper that orval needs.
- `openapi.yaml` is the root bundle built by `npm run contracts:bundle`. It must be rebuilt for spec changes to be seen.
- `resolveSchema` gives each branch its own copy of `seen`, so only a true ancestor cycle is cut off, not repeated use of the same schema.
