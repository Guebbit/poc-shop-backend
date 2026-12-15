---
source: tests/unit/scripts/contracts/openapi-document.test.ts
source_sha256: eab1ee67ff7c08605a147c48be54a419b856150c2962b107316405a4d3f0dce1
context_sha256: c4bd554f18d5271fc4bb38b9139eae2deecf74ddb753db46abe3219ffa2e5889
generated_at: 2026-12-14T16:40:28.889399+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/openapi-document.test.ts

## Purpose
Unit tests for the shared OpenAPI helpers in `scripts/contracts/openapi-document.ts`: the parse guard and the operation walk that every bundler step uses. Tests use minimal YAML-stringified documents and check what the guard refuses and which path-item keys count as operations.

## Key elements
- **`parseOpenApi` tests**: a YAML object round-trips to the expected document. A scalar, a list, or empty text each throw an error matching `/did not parse to an object/`.
- **`operationsOf` tests**: for a path item with `parameters`, `summary`, `get` and `delete`, plus an empty path item, only `get /widgets/{id}` and `delete /widgets/{id}` come back, as `{ route, method }` entries. A document with no `paths` yields `[]`.
- **`pathItemOf` helper**: builds a minimal document with a single `/x` path item and returns that item from `parseOpenApi(...).paths`.
- **`securityOpenMethods` tests**: only methods declaring exactly `security: []` are reported, as uppercase names (`['POST']`). Methods are excluded if their `security` is `[{}, { bearerAuth: [] }]` or `[{ bearerAuth: [] }]`, or if they have no `security`. A path item with no operations yields `[]`.

## Relationships
Imports `parseOpenApi`, `operationsOf` and `securityOpenMethods` from `scripts/contracts/openapi-document.ts`, the only module under test. It also uses the `yaml` package's `stringify` to build the inputs.

## Notes
- `describe`, `it` and `expect` are used without imports, so they come from a global test runner setup.
- Non-operation path-item keys such as `parameters` and `summary` are deliberately ignored by `operationsOf`.
- Operations are listed in the order they appear in the path item.
