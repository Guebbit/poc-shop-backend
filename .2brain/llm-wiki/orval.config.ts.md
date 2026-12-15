---
source: orval.config.ts
generated_at: 2026-12-15T05:52:47.531567+00:00
model: claude-code:claude-sonnet-5-5
---

# orval.config.ts

## Purpose
Orval configuration that generates typed models and Zod validators from `openapi.yaml`. The project consumes only generated TS types and Zod schemas, with no in-repo HTTP client. Because of this, a single `zod` client block covers both needs.

## Key elements
- **Default export (`defineConfig`)**: defines one Orval target, `zodSchemas`.
- **`input`**: `./openapi.yaml`.
- **`output.mode: 'single'`**: puts all generated operations in one file.
- **`output.target`**: `./api.generated/schemas.zod.ts`, the output path for the Zod validators (the config's comments refer to it as `@api/schemas.zod`).
- **`output.schemas`**: `./api.generated/models`, the output path for the raw TS model interfaces (the config's comments refer to it as `@api/models`).
- **`output.client: 'zod'`**: generates schemas and types only, with no operation-calling functions.
- **`override.zod.strict`**: `{ query: true, body: true, response: true }`.
- **`override.zod.generateEachHttpStatus: true`**: generates one schema per documented HTTP status, such as `Login200Response` and `Login422Response`.

## Relationships
No graph neighbors. This file does not import any local modules. It only imports `defineConfig` from the external `orval` package and reads `openapi.yaml` as its input.

## Notes
- **Strict mode:** Zod's plain `zod.object` silently strips unknown keys. Every fragment in the OpenAPI spec declares `additionalProperties: false`, so `strict` keeps the validators as tight as that contract.
- **Query strictness:** with strict `query`, an undeclared query parameter (a typo or stale name) is rejected with a 422. It is not silently dropped.
- **Per-status schemas:** without `generateEachHttpStatus`, only the success branch gets a schema.
- **Other clients:** the comments list `fetch`, `axios`, the query libraries, `hono` and `mcp` as options. They are not used, because nothing in the repo would consume them. `hono` would also not suit an Express backend.
- **Generated output:** the `api.generated/` directory is generated output, so change `openapi.yaml` or this config rather than the generated files.
