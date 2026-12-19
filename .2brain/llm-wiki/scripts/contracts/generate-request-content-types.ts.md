---
source: scripts/contracts/generate-request-content-types.ts
generated_at: 2026-12-19T10:39:44.306944+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-request-content-types.ts

## Purpose
A `tsx` script that reads the bundled `openapi.yaml` and generates two backend-only files under `api.generated/`. The first is the request media-type table (`REQUEST_CONTENT_TYPES`), written to the path given by `--out`. The second is a route table (`OPERATION_ROUTES`), written to `operation-routes.ts` in the same folder as `--out`. The runtime guards read these tables, so nothing is parsed or compiled at boot. The 415 content-type guard (`src/infrastructure/http/middlewares/content-type.ts`) uses the first table. The 405 method-not-allowed handler (`src/infrastructure/http/middlewares/method-not-allowed.ts`) uses the second.

Usage: `tsx scripts/contracts/generate-request-content-types.ts --out <path> [--check]`. `--out` names the content-types file. `npm run gen:api` rebuilds the generated files.

## Key elements
- `INPUT` / `OUTPUT` / `document`: `INPUT` is `openapi.yaml` at the repo root. `OUTPUT` comes from `--out`. `document` is the parsed contract.
- `compileTemplate(template)`: turns a contract path such as `/products/{id}/restore` into the source text of a case-insensitive regex literal. It escapes the literal text, replaces each `{param}` with `[^/]+`, and also returns the parameter count. It handles params inside a segment, for example `products-{page}.xml`.
- `renderRows()`: emits one row per write operation (`WRITE_METHODS`) that exists in the contract. Each row has `method`, `pattern`, `parameterCount` and `types`. `types` holds the declared request-body media types. A write operation with no `requestBody` gets `types: []`, so any body is refused. Rows are sorted by fewest parameters first, then by `METHOD route` key.
- `renderRouteRows()`: emits one row per path with `pattern`, `parameterCount`, `module`, `methods` and `securityOpenMethods`. `module` is the first `x-module` found across the path's operations, or `null` if none has one. `methods` lists the upper-case HTTP methods declared on the path. `securityOpenMethods` comes from `securityOpenMethods(operations)` and lists the methods with `security: []`. Rows are sorted by parameter count, then by route.
- `output` / `routesOutput`: the full text of each generated file. Each has a "DO NOT EDIT" header and an exported interface (`RequestContentType`, `OperationRoute`). The exported constants are `REQUEST_CONTENT_TYPES` and `OPERATION_ROUTES`.
- Final two `writeOrCheck` calls: write both files, or under `--check` compare them with what is on disk and exit 1 on a mismatch.

## Relationships
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck`, which implements write-or-verify and the `--check` behaviour.
- `scripts/contracts/openapi-document.ts`: supplies `parseOpenApi`, `HTTP_METHODS`, `WRITE_METHODS` and `securityOpenMethods`.
- `scripts/cli.ts`: supplies `requiredPath`, which resolves `--out` against `REPO_ROOT`.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`.
- `tests/cross-cutting/contract-error-declarations.test.ts` is a graph neighbor. Nothing in this file shows how the two interact.

## Notes
- The script does its work at import time. Everything runs at top level, with no `main` function and no exports.
- Rows are sorted fewest parameters first so that static segments such as `/products/search` match before `/products/{id}`. Ties are broken by key so regeneration gives a stable diff.
- Patterns are case-insensitive (`/i`) because Express routing is, so `/Account` has to hit the same guards as `/account`.
- Only write methods get content-type rows. Non-write methods are not listed in `REQUEST_CONTENT_TYPES`.
- `operation-routes.ts` is a generated output, not a hand-written source file. It is created beside the `--out` file whenever this script runs.
