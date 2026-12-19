---
source: scripts/contracts/generate-redirect-query.ts
<<<<<<< HEAD
source_sha256: 7f4bf134aac3ed4df2479053d3d916e23a52aace935f17ee48720e4a08d680bb
context_sha256: 65f90d0859b4ec61118266fd6e9a2ccb1da4918f134ca853204e7aee5adf5b04
generated_at: 2026-12-14T10:17:10.475668+00:00
=======
generated_at: 2026-12-19T06:03:23.554802+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-redirect-query.ts

## Purpose
<<<<<<< HEAD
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
=======
A `tsx` script that reads `openapi.yaml` and generates a TypeScript file listing the closed sets of values a redirect can put in its query string. Each `302` response that declares the vendor key `x-redirect-query` (a map of parameter name to an enum schema) contributes a row. The motivating case is the OAuth callback's `?error=` codes, because the redirect the browser follows is the only place a client learns why the round trip failed.

## Key elements
- `RedirectQuery` (type): the shape of a response's `x-redirect-query`, which maps a parameter name to `{ enum?: string[] }`.
- `INPUT`: the absolute path of `openapi.yaml` at the repo root.
- `OUTPUT`: the absolute path to write, taken from the required `--out` argument.
- `enums`: an accumulator keyed by operation id, then parameter name, holding the allowed values.
- `collectEnums(operation)`: goes through an operation's responses and records each `x-redirect-query` parameter that has an `enum`. It skips operations with no `operationId`.
- `output`: the generated file text. It has a "DO NOT EDIT" header and exports `REDIRECT_QUERY_ENUMS`, the `enums` object serialized as JSON with 4-space indent and `as const`.
- The script runs at module top level. It parses the spec, collects enums for every operation, then calls `writeOrCheck`.

Usage: `tsx scripts/contracts/generate-redirect-query.ts --out <path> [--check]`

## Relationships
- `scripts/cli.ts`: supplies `requiredPath('out', REPO_ROOT)`, which resolves the `--out` argument.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, which the script uses to build the `openapi.yaml` input path and to resolve the output path.
- `scripts/contracts/openapi-document.ts`: supplies `parseOpenApi`, `operationsOf` and the `Operation` type, used to walk the spec's operations.
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck`, which writes the file. Under `--check` it writes nothing and exits 1 on a mismatch.

## Notes
- The enum values are written inline in the spec fragment, not as a component schema. The bundler inlines a `$ref` under an `x-` key and prunes the component, so a `$ref` would not survive.
- `x-redirect-query` is not in the OpenAPI types, so the script casts each response to read it.
- Only parameters that have an `enum` on an operation with an `operationId` are emitted. Later duplicates of the same operation and parameter overwrite earlier ones.
- The output goes beside the backend's other generated contract files under `api.generated/`. The frontend's route-table generator writes the same table into its own routes file.
- The generated header says to regenerate with `npm run gen:api`.
>>>>>>> core
