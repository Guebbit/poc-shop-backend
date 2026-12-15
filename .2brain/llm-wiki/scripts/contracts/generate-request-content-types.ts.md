---
source: scripts/contracts/generate-request-content-types.ts
generated_at: 2026-12-15T05:57:05.273601+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-request-content-types.ts

## Purpose
A `tsx` script, run as part of `npm run gen:api`, that reads the bundled `openapi.yaml` and generates two backend-only files under `api.generated/`. The file named by `--out` lists which request media types each write operation accepts. A second file, `operation-routes.ts`, is written in the same folder and lists each path's methods and owning module. Runtime middleware reads both, so no matcher is built at boot. With `--check` it writes nothing and exits 1 if the files on disk differ.

## Key elements
- `INPUT` / `OUTPUT` / `document`: `INPUT` is `openapi.yaml` at the repo root. `OUTPUT` comes from the required `--out` argument. `document` is the parsed contract.
- `compileTemplate(template)`: turns a path template such as `/products/{id}/restore` into the source text of a case-insensitive regex literal. It escapes the literal text, replaces each `{param}` (including ones inside a segment) with `[^/]+`, and returns `{ literal, parameterCount }`.
- `renderRows()`: builds the `REQUEST_CONTENT_TYPES` rows. It has one row per write operation (`WRITE_METHODS`) and gives each `{ method, pattern, parameterCount, types }`. A write with no `requestBody` gets `types: []`, so any body is refused.
- `renderRouteRows()`: builds the `OPERATION_ROUTES` rows, one per path. Each row holds `pattern`, `parameterCount`, `module` (the first `x-module` found on the path's operations, or `null`), `methods`, and `securityOpenMethods`.
- `output` / `routesOutput`: the full text of the two generated files. Each has a "do not edit" header and an exported interface (`RequestContentType` or `OperationRoute`). Each also has an exported const array (`REQUEST_CONTENT_TYPES` or `OPERATION_ROUTES`).
- The final `writeOrCheck` calls write both files, or compare them under `--check`.

## Relationships
- `scripts/contracts/openapi-document.ts`: supplies `parseOpenApi`, `HTTP_METHODS`, `WRITE_METHODS`, and `securityOpenMethods`.
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck`, which handles writing and the `--check` comparison.
- `scripts/cli.ts`: supplies `requiredPath`, which parses `--out`.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, used to resolve `openapi.yaml` and `--out`.
- `tests/cross-cutting/contract-error-declarations.test.ts` is a graph neighbor. Nothing in this file shows how the two interact.

## Notes
- Both tables are sorted by fewest path parameters first, then by key. A static path such as `/products/search` is therefore tried before `/products/{id}`, and regenerating gives a stable diff.
- Regexes are case-insensitive to match Express routing.
- The script does its work at module load. There are no exported functions, and the parse and write happen as soon as it is run.
- `DELETE` is among the write methods, so a body-less `DELETE` is listed with no accepted types.
- The header comment says the generated tables are read by the 415 content-type guard and the 405 method-not-allowed handler in the HTTP middlewares.
