---
source: scripts/contracts/generate-request-content-types.ts
generated_at: 2026-12-14T10:17:24.774089+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-request-content-types.ts

## Purpose
A build-time script that reads the bundled `openapi.yaml` and generates two backend files under `api.generated/`. The first is the request media-type table, which lists the content types each write operation accepts. The second, written beside it, lists the methods and owning module of each contract path. Per the header comments, HTTP middlewares read these tables to refuse bodies in undeclared types (415) and to answer a wrong method on a known path with 405 + `Allow`. It is run through `npm run gen:api` and supports `--check`.

## Key elements
- `INPUT` / `OUTPUT` / `document`: `openapi.yaml` under `REPO_ROOT`, the `--out` path (via `requiredPath`), and the parsed contract.
- `compileTemplate(template)`: turns a path template such as `/products/{id}/restore` into a case-insensitive regex literal (`/^\/products\/[^/]+\/restore$/i`). It escapes regex characters, replaces each `{param}` with `[^/]+`, and returns the literal plus `parameterCount`. A param may sit inside a segment.
- `renderRows()`: one row per write-method operation (`WRITE_METHODS`) with `method`, `pattern`, `parameterCount` and `types`. A write operation with no `requestBody` gets `types: []`, so any body is refused. Rows are sorted by fewest params, then by key.
- `renderRouteRows()`: one row per path with `pattern`, `parameterCount`, `module`, `methods` and `securityOpenMethods`. `module` is the first `x-module` found across the methods, or `null`. Rows are sorted by fewest params, then by route.
- `output` / `routesOutput`: the full text of the two generated files. They export `RequestContentType` / `REQUEST_CONTENT_TYPES` and `OperationRoute` / `OPERATION_ROUTES`, each with a "DO NOT EDIT" header.
- The final two `writeOrCheck` calls write `OUTPUT` and the sibling routes file (named `operation-routes.ts` in the same folder as `--out`), or compare them with disk under `--check`.

## Relationships
- `./generated-file`: provides `writeOrCheck`, which does the write or the `--check` comparison (exit 1 on mismatch).
- `./openapi-document`: provides `parseOpenApi`, `HTTP_METHODS`, `WRITE_METHODS` and `securityOpenMethods`.
- `../cli`: provides `requiredPath`, which reads `--out`.
- `../modules-on-disk`: provides `REPO_ROOT`.
- `tests/cross-cutting/contract-error-declarations.test.ts` is a graph neighbor, but the file's content shows no direct interaction with it.

## Notes
- Rows are sorted so static segments such as `/products/search` are tried before `/products/{id}`. Ties are broken by key so regenerations give stable diffs.
- Patterns are emitted as regex literals, so the guard compiles nothing at boot. They are case-insensitive to match Express routing.
- The script does everything at module top level (parse, render, write), so importing it has side effects and `--out` is required.
- It is backend only; the frontend has no server to guard.
- The routes file is always written into the same folder as `--out`.
