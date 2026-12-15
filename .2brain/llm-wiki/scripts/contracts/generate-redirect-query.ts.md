---
source: scripts/contracts/generate-redirect-query.ts
source_sha256: 7f4bf134aac3ed4df2479053d3d916e23a52aace935f17ee48720e4a08d680bb
context_sha256: 65f90d0859b4ec61118266fd6e9a2ccb1da4918f134ca853204e7aee5adf5b04
generated_at: 2026-12-14T10:17:10.475668+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-redirect-query.ts

## Purpose
A `tsx` script that reads `openapi.yaml` and generates a TypeScript file of the closed value sets a redirect puts in its query string. Every `302` response that declares `x-redirect-query` (parameter name → enum schema) becomes an entry keyed by operation id, then parameter. The motivating case is the OAuth callback's `?error=` codes, since the redirect is the only place a client learns why the round trip failed.

## Key elements
- `RedirectQuery` (type): shape of a response's `x-redirect-query`, a map of parameter name to `{ enum?: string[] }`.
- `INPUT`: absolute path to the bundled `openapi.yaml` at the repo root.
- `OUTPUT`: absolute path from the required `--out` argument.
- `enums`: accumulator of operation id → parameter name → allowed values.
- `collectEnums(operation)`: iterates an operation's responses, reads the vendor key `x-redirect-query` (cast, since the OpenAPI types don't declare it), and records each parameter's `enum`. It skips operations without an `operationId` and parameters without an `enum`.
- `output`: the full generated file text. It has a "DO NOT EDIT" header and exports `REDIRECT_QUERY_ENUMS` as a JSON-serialized `as const` object with 4-space indentation.
- The top-level flow parses the spec, runs `collectEnums` over every operation, and calls `writeOrCheck(OUTPUT, output, 'openapi.yaml')`.

## Relationships
- `scripts/cli.ts`: supplies `requiredPath('out', REPO_ROOT)`, which resolves the `--out` argument.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, used to locate the spec and as the base for `--out`.
- `scripts/contracts/openapi-document.ts`: supplies `parseOpenApi`, `operationsOf` and the `Operation` type for reading the spec.
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck`, which writes the file or, under `--check`, compares it with disk and exits 1 on a mismatch.

## Notes
- It runs as a script on import. There are no exports, and it reads, collects and writes at module top level.
- The `x-redirect-query` enum is written inline in the fragment because the bundler inlines a `$ref` under an `x-` key and prunes the component.
- The output goes beside the backend's other generated contract files under `api.generated/`. Per the header comment, the frontend's route-table generator writes the same table into its own routes file.
- The generated header points to `npm run gen:api` as the regeneration command.
- Usage: `tsx scripts/contracts/generate-redirect-query.ts --out <path> [--check]`.
