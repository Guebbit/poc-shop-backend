---
source: orval.config.ts
generated_at: 2026-12-14T10:01:59.303070+00:00
model: claude-code:claude-sonnet-5-5
---

# orval.config.ts

## Purpose
Orval configuration that generates TypeScript models and Zod validators from `./openapi.yaml`. The project only consumes generated types and validators, with no in-repo HTTP client, so `zod` is the only client generated.

## Key elements
- **Default export (`defineConfig`)**: defines a single config entry, `zodSchemas`.
- **`input`**: `./openapi.yaml`.
- **`output.mode: 'single'`**: all generated operation and validator code goes in one file.
- **`output.target`**: `./api.generated/schemas.zod.ts`, the output path for the Zod validators.
- **`output.schemas`**: `./api.generated/models`, the output directory for raw TS model interfaces. These are produced regardless of the client choice.
- **`output.client: 'zod'`**: generates schemas and types only, with no call functions.
- **`override.zod.strict`**: `{ query: true, body: true, response: true }`. The generated objects reject unknown keys instead of silently stripping them.
- **`override.zod.generateEachHttpStatus: true`**: emits one schema per documented status code (e.g. `Login200Response`, `Login422Response`), not one per operation.

## Relationships
None. This file has no graph neighbors.

## Notes
- Strictness exists because every fragment in the spec declares `additionalProperties: false`. Without `strict`, Zod would strip unknown keys, making the validators weaker than the contract.
- `strict.response` makes the generated validators usable as an over-serialization guard.
- `strict.query` makes an undeclared query parameter return a 422 instead of being dropped. Dropping it would return unfiltered results as if the filter had been applied.
- `generateEachHttpStatus` is needed so error responses (401, 422) can be checked against their declared shapes.
- The inline comments list the other `client` options: fetch/axios, the query/swr/angular hooks, `hono` (requires Hono), and `mcp`. They are not used here.
