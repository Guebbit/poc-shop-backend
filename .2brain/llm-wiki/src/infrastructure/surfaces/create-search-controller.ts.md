---
source: src/infrastructure/surfaces/create-search-controller.ts
source_sha256: 3276234f3ea6536a80f6493b2efafc48c4f6f8267ca4a087603b9344598067d1
context_sha256: b7c9810f62f99b03f1d33ef7d14af07af23a9735e9a2ae11383896b1375b6710
generated_at: 2026-12-19T11:07:03.479564+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/surfaces/create-search-controller.ts

## Purpose
Provides the shared shape of every list-and-search controller. Each module exposes `GET /x` and `POST /x/search` behind one handler. The flow is: read input from the `search` surface, merge in module-specific fields, validate against the module's schema, run the search, send a success response, and catch errors. Only the extra query fields and the search call differ per module.

## Key elements
- **`SearchControllerSpec<TSchema, TResult>`**: the per-entity config:
  - `entity`: plural name (e.g. `'notes'`), used to name the operation (`getNotes`).
  - `schema`: the Zod schema that the merged input is validated against.
  - `extendInput?`: optional `(input, request) => overlay`. It returns only the overlay fields, such as coercions or request-derived values.
  - `runSearch(parsed, request)`: runs the module's search and returns a `Promise<TResult>`.
- **`mergedSearchInput(request, extendInput?)`**: builds the pre-validation input. It calls `readInput` with `surface: 'search'`, `stringArrays: ['id']` and `csvLists: ['sort']`, then spreads the `extendInput` overlay on top.
- **`createSearchController(spec)`**: returns an Express handler built with `namedHandler`. It merges the input, calls `parseBody` (which sends a 422 and returns `undefined` on failure), runs `runSearch`, replies with `successResponse`, and handles errors with `catchAs(response, operation)`.

## Relationships
- Uses `readInput` from `src/infrastructure/http/request.ts`, `successResponse` from `src/infrastructure/http/response.ts`, and `catchAs`, `namedHandler`, `operationName` and `parseBody` from `src/infrastructure/http/controller.ts`.
- Used by the module controllers `src/modules/notes/controllers/get-notes.ts`, `src/modules/orders/controllers/get-orders.ts`, `src/modules/orders/controllers/get-orders-export.ts`, `src/modules/orders/controllers/get-purchase-holds.ts`, `src/modules/payments/controllers/get-payments.ts`, `src/modules/payments/controllers/get-payment-attention.ts`, `src/modules/payments/controllers/get-refunds.ts`, `src/modules/products/controllers/get-products.ts`, `src/modules/tasks/controllers/get-tasks.ts` and `src/modules/users/controllers/get-users.ts`. Each supplies its own entity, schema, optional `extendInput` and `runSearch`.
- Covered by `tests/unit/infrastructure/surfaces/create-search-controller.test.ts`.

## Notes
- `mergedSearchInput` is exported so a response cache can key on exactly the value the controller validates. A key built any other way could disagree with the controller about which question a request asks.
- `id` goes through `stringArrays`, not `ids`. `ids` collapses a repeated key to its first entry, so `?id=a&id=b` would silently become `?id=a`.
- `csvLists: ['sort']` splits only a query-string CSV. A CSV in a POST body is not split, so the schema's enum rejects it.
- A body exists only on `POST …/search`. A GET's body is never parsed, so `request.body` is `undefined` there.
- The operation name (`get` + entity) appears in stack traces, the request log line and the generated `docs/modules/` surface tables.
- When validation fails, the handler returns early after `parseBody` has already responded.
