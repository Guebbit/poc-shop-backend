---
source: orval.config.ts
source_sha256: e52730e5f9646ea3c653717aef2d987f949e738a2e4a61abe8003a391efa7afd
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:34:05.817171+00:00
model: claude-code:claude-sonnet-5-5
---

# orval.config.ts

## Purpose
Orval configuration that generates TypeScript models and Zod validators from `openapi.yaml`. The project only consumes generated types and validators, with no in-repo HTTP client. For that reason a single block with the `zod` client covers both needs.

## Key elements
- **Default export (`defineConfig`)**: contains one config entry, `zodSchemas`.
- **`input`**: `./openapi.yaml`.
- **`output.mode: 'single'`**: puts everything in one file.
- **`output.target`**: the generated Zod validators file, written under `./api.generated/`. The comments refer to it as `@api/schemas.zod`.
- **`output.schemas`**: the directory for the raw TS model interfaces, also under `./api.generated/`. The comments refer to it as `@api/models`. Orval emits these whatever client is chosen.
- **`output.client: 'zod'`**: generates schemas and types only, with no call functions. The inline comments list the other clients (fetch, axios, react-query, hono, mcp and so on) and say why each is unused.
- **`override.zod.strict`**: `{ query: true, body: true, response: true }`.
  - Orval would otherwise emit plain `zod.object`, which silently strips unknown keys. Strict mode makes the validators match the contract's `additionalProperties: false`.
  - Strict `response` makes the contract judge act as an over-serialization guard.
  - Strict `query` makes an undeclared query parameter return 422 instead of being dropped.
- **`override.zod.generateEachHttpStatus: true`**: emits one schema per documented status (for example `Login200Response` and `Login422Response`), not one per operation.

## Relationships
The graph lists no neighbors, so this file has no tracked dependencies on other files. It is a standalone configuration that Orval reads.

## Notes
- Strictness on `query`, `body` and `response` is deliberate. Loosening it would weaken the validators below the contract.
- The generated output is produced by Orval. Change the config or the OpenAPI spec and regenerate, rather than editing it by hand.
- Switching `client` only makes sense if something in the repo consumes the resulting functions. The comments note that `hono` needs the Hono framework, not Express.
