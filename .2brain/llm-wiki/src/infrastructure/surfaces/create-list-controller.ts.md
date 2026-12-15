---
source: src/infrastructure/surfaces/create-list-controller.ts
source_sha256: 537a71ca2a5af776f55504558b593601820f89cf3cfbd0787fc044f39bbf7787
context_sha256: bd5b47ba163a554f6ad76eca233f9cd4c829b1cca736ded23af0f89bfba37af6
generated_at: 2026-12-14T11:17:45.997002+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/surfaces/create-list-controller.ts

## Purpose
A factory that builds the Express handler for a module's paged-list endpoint (`GET /x`). The shared flow is written once: read input from the `list` surface, validate it against the query schema, run the module's query, send the result, and catch failures. It is a sibling of `createSearchController`. The two are kept separate because a search reads the body first, while a list has no body to read.

## Key elements
- **`ListControllerSpec<TSchema, TResult>`** is the per-entity configuration:
  - `entity`: the plural camelCase entity name, such as `'inventoryLevels'`. It names the operation (`getInventoryLevels`) for logs, stack traces and the generated `docs/modules/` tables.
  - `schema`: the generated query schema, relaxed for query strings (`page`/`pageSize`, then `.partial()`). Absent values stay absent so `normalizePagination` can own the defaults.
  - `input?`: a `RequestInputDeclaration` without `surface`, for fields a query string can't type. The surface is always `list` here.
  - `runList(parsed, request)`: the module's own query. It returns the bare payload, not a pre-wrapped response.
- **`createListController(spec)`** returns the handler, built with `namedHandler(operation, ...)`. `operation` is `operationName('get', entity)`. Per request, the handler:
  1. Calls `readInput(request, { ...input, surface: 'list' })`.
  2. Passes the result to `parseBody(schema, ..., response)`. On failure `parseBody` has already responded (the source comment says 422) and returned a falsy value, so the handler resolves immediately.
  3. Calls `runList`, then `successResponse(response, result)`.
  4. Attaches `catchAs(response, operation)`, which logs the failure under the operation name and responds 500.

## Relationships
- **`@infrastructure/http/controller`** supplies `namedHandler`, `operationName`, `parseBody` and `catchAs`.
- **`@infrastructure/http/request`** supplies `readInput` and the `RequestInputDeclaration` type.
- **`@infrastructure/http/response`** supplies `successResponse`.
- **Module controllers** call `createListController`. These are `get-api-keys`, `get-account-consultations`, `get-audit`, `get-preorder-fulfillment-orders`, `get-inventory-levels`, `get-preorder-levels`, `get-stock-movements`, `get-observability-audit`, `get-returns`, `get-deliveries` and `get-subscriptions`. Each supplies its own `entity`, `schema` and `runList`.
- **`createSearchController`** is referenced in the docs as the sibling factory. It uses the same bare-payload convention for `runSearch`.

## Notes
- `runList` must return the bare payload. `successResponse` sends it as the body as it is, so wrapping it in the service would wrap it twice.
- The schema should be `.partial()`-relaxed so absent pagination values reach `normalizePagination` unset.
- The handler always returns a Promise. It is `Promise.resolve()` when validation fails.
