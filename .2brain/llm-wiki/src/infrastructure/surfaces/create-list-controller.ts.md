---
source: src/infrastructure/surfaces/create-list-controller.ts
source_sha256: 537a71ca2a5af776f55504558b593601820f89cf3cfbd0787fc044f39bbf7787
context_sha256: 96682fc54b442606966ad62d519f7b4ab7bf3db856254cfe15b79c9e35b50e66
generated_at: 2026-12-19T11:06:51.060634+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/surfaces/create-list-controller.ts

## Purpose
Provides a factory that builds the paged-list Express controller once for all modules. The flow is: read the query-string input with `readInput(surface: 'list')`, validate it against a query schema, run the module's service, send the result, and route failures through `catchAs`. It sits beside `createSearchController` but is kept separate. A search reads the request body first, so one controller can serve both `GET /x` and `POST /x/search`. A list has no body to read.

## Key elements
- **`ListControllerSpec<TSchema, TResult>`** is the per-entity configuration:
  - `entity`: the plural, camel-cased entity name (e.g. `'inventoryLevels'`). It is used to name the operation.
  - `schema`: the generated query schema. It is relaxed so a query string can satisfy it: `page`/`pageSize` are added from `@infrastructure/http/schemas`, then `.partial()` is applied. Absent values stay absent so `normalizePagination` can own the defaults.
  - `input?`: optional declaration for fields a query string cannot type. It is `RequestInputDeclaration` without `surface`.
  - `runList(parsed, request)`: the module's own query. It returns the bare payload, not a pre-wrapped response.
- **`createListController(spec)`** returns an Express handler named for the entity. It does the following:
  1. Builds `operation = operationName('get', entity)`, e.g. `getInventoryLevels`. This name appears in stack traces, the request log line and `docs/modules/`.
  2. Wraps the handler with `namedHandler(operation, ...)`.
  3. Calls `parseBody(schema, readInput(request, { ...input, surface: 'list' }), response)`. If validation fails, `parseBody` has already sent a 422 and returned `undefined`, so the handler resolves early.
  4. Calls `runList`, sends the result with `successResponse(response, result)`, and attaches `.catch(catchAs(response, operation))`. That logs the failure under `operation` and sends a 500.

## Relationships
- `@infrastructure/http/controller` supplies `namedHandler`, `operationName`, `parseBody` and `catchAs`.
- `@infrastructure/http/request` supplies `readInput` and the `RequestInputDeclaration` type.
- `@infrastructure/http/response` supplies `successResponse`.
- Module controllers call this factory with their own spec. These include `get-api-keys`, `get-audit`, `get-account-consultations`, `get-preorder-fulfillment-orders`, `get-inventory-levels`, `get-preorder-levels`, `get-stock-movements`, `get-observability-audit`, `get-returns`, `get-country-settings`, `get-exemption-reasons` and `get-tax-rates`.
- It is the sibling of `createSearchController`. Its `runList` follows the same bare-payload convention as that factory's `runSearch`.

## Notes
- `runList` must return the bare payload. `successResponse` sends it as the body as it is, so a service that pre-wraps its result would wrap it twice.
- The `surface` is always `'list'`. The `input` option deliberately omits `surface`, and the spread order forces `'list'`.
- The handler returns `Promise.resolve()` on validation failure, so the Express handler always returns a promise.
- The input-merging rules are documented in `docs/understand/request-input.md`.
