---
source: scripts/contracts/generate-redirect-query.ts
generated_at: 2026-12-19T10:39:27.240668+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-redirect-query.ts

## Purpose
A `tsx` script that reads `openapi.yaml` and generates a TypeScript file listing the closed sets of values a redirect can put in its query string. Each `302` response that declares `x-redirect-query` (a map of parameter name to an enum schema) contributes entries. The main case is the OAuth callback's `?error=` codes, which are the only way a client learns why the round trip failed. The enum values are written inline in the fragment, not as a component schema, because the bundler inlines a `$ref` under an `x-` key and prunes the component.

## Key elements
- `RedirectQuery` (type): the shape of a response's `x-redirect-query`, a record of parameter name to `{ enum?: string[] }`.
- `INPUT`: the absolute path of the bundled `openapi.yaml` at the repo root.
- `OUTPUT`: the absolute path to generate, taken from the required `--out` argument.
- `enums`: an accumulator keyed by operation id, then parameter name, holding the allowed values.
- `collectEnums(operation)`: goes through an operation's responses and reads the vendor key `x-redirect-query`, which it casts because the OpenAPI types don't declare it. It records each parameter's `enum`, skipping operations with no `operationId` and parameters with no `enum`.
- `output`: the generated file text. It has a "DO NOT EDIT" header and `export const REDIRECT_QUERY_ENUMS = {...} as const;`, with the JSON indented by 4 spaces.

The script runs on import. It parses the spec, collects enums for every operation, and then calls `writeOrCheck`.

## Relationships
- `scripts/cli.ts`: supplies `requiredPath`, which resolves the `--out` argument against `REPO_ROOT`.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, used to locate `openapi.yaml` and to resolve the output path.
- `scripts/contracts/openapi-document.ts`: supplies `parseOpenApi`, `operationsOf` and the `Operation` type, used to read the spec and iterate its operations.
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck`, which writes the output or, under `--check`, compares it with the file on disk.

## Notes
- Usage: `tsx scripts/contracts/generate-redirect-query.ts --out <path> [--check]`. With `--check`, nothing is written and the process exits 1 on a mismatch.
- The header names `npm run gen:api` as the regeneration command.
- The output sits beside the backend's other generated contract files under `api.generated/`. The frontend's route-table generator writes the same table into its own routes file.
