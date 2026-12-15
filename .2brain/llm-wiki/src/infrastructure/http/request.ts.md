---
source: src/infrastructure/http/request.ts
source_sha256: 99b45d1b337bd610bf200331f01726189ea197bebc2b25bc753145e2a60e35bb
context_sha256: 33fde4a01ad9182a65b4a0d0058107ae984ac805f158adb5068380f251ae9443
generated_at: 2026-12-14T11:05:10.892205+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/request.ts

## Purpose
Multi-source input binding for Express routes. A value may arrive as a route param, query string, or JSON/multipart body field, and one controller can serve an operation and its aliases (e.g. `GET /notes?text=x` and `POST /notes/search {text}`). This module owns the binding rules behind a single entry point, `readInput`, so controllers don't re-assemble them.

## Key elements
- **`readInput(request, declaration)`**: the main entry point. Reads a route's input according to a `RequestInputDeclaration` and returns a `Record<string, unknown>`, with declared `ids` typed as `string`. It decodes a transport and does not validate, so anything it can't recognise reaches the downstream schema intact.
- **`RequestInputDeclaration<TId>`**: the per-route declaration.
  - `surface` picks the sources and precedence.
  - `ids` are real identifiers, where an empty value falls through to the next source.
  - `booleans`, `numbers`, `stringArrays`, `csvLists` and `jsonFields` list the fields to decode on string transports.
  - `anyTrue` lists fields that are OR'd across sources instead of ranked (e.g. `hardDelete`). They are decoded as booleans automatically.
- **`RequestSurface`**: a closed set, `'search' | 'list' | 'write' | 'create' | 'delete' | 'path'`.
- **`RequestInputSource`**: `'params' | 'body' | 'query'`.
- **`SURFACE_SOURCES` (internal)**: maps each surface to its sources, highest precedence first:
  - `search`: body, query
  - `list`: query
  - `write`: params, body
  - `create`: body
  - `delete`: params, query
  - `path`: params
- **`bodyRecordOf(request)`**: returns `request.body` as a plain object, or `{}` if it is undefined, an array, or a scalar. It is typed as `Pick<Request, 'body'>`.
- **`parseFormBoolean`** (exported): decodes `'true'`/`'false'` strings through `parseBooleanWord`. Unrecognised values are returned untouched.
- **`parseFormCsvList`** (exported): splits comma-separated values into trimmed tokens and flattens repeated keys. A blank value returns `undefined`. A value that isn't strings all the way down is returned untouched.
- **`parseFormNumber` and `parseFormJson` (internal)**:
  - `parseFormNumber` decodes finite numbers and leaves an empty string alone.
  - `parseFormJson` decodes JSON via `getJson` and returns the raw value if parsing fails.

## Relationships
- Imports `parseBooleanWord` from `src/infrastructure/config/fields.ts`, and `isPlainObject` and `stripUndefined` from `src/infrastructure/object-guards.ts`.
- The comments say `parseFormBoolean` is exported for the multipart boolean schemas in `schemas.ts`.
- The comments say `bodyRecordOf` is typed by `body` alone because `uploads.ts` only has that much of the request.
- It also imports `coerceStringArray` and `getJson` from `@guebbit/js-toolkit`, and the `Caller`, `CallerContext` and `TenantCallerContext` types from `@types`.
- The surface names (`search`, `list`, `write`/`create`, `delete`) match the `create-search-controller.ts`, `create-list-controller.ts`, `create-update-controller.ts` and `create-delete-controller.ts` files in `src/infrastructure/surfaces/`, which are the likely consumers of `readInput`.
- The other neighbors (middlewares, `ids.ts`, `metrics-http.ts`, `authorizations.ts`, `staff-read.ts`) probably relate through parts of the file beyond what is shown here.

## Notes
- Precedence goes by key presence, not value. The highest source that carries the key wins, even if its value is falsy. Declared `ids` are the exception: they use an `||` chain, so empty values fall through.
- Absent stays absent. There are no defaults of `false` or `[]`, so a partial update can't wipe fields that weren't sent.
- Explicit `undefined` keys are dropped, so they don't become Mongoose filter clauses.
- Decoding is applied per source and only to string transports (params, query, multipart body). A JSON body keeps its own types.
- Decoding exists because `!!'false'` is `true`, which previously made `?hardDelete=false` permanently delete a record.
- `hardDelete` is `anyTrue`: any source stating `true` wins, undecodable values pass through, and otherwise the result is `false`, or absent if no source stated it.
- New surface combinations must be added deliberately to `RequestSurface` and `SURFACE_SOURCES`.
- Further documentation is referenced at `docs/understand/request-input.md`.
