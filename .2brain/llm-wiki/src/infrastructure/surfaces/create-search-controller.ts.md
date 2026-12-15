---
source: src/infrastructure/surfaces/create-search-controller.ts
source_sha256: 3276234f3ea6536a80f6493b2efafc48c4f6f8267ca4a087603b9344598067d1
context_sha256: 1e36342967905bed6f6fe40c2356b91a45b64ca7f512a467f8bf04374e9c1728
generated_at: 2026-12-14T11:18:15.052009+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/surfaces/create-search-controller.ts

## Purpose
Provides the shared controller shape for every list-and-search module, where each module exposes `GET /x` and `POST /x/search` through one controller. The flow is: read input from the `search` surface, overlay any module-specific fields, validate against the module's schema, run the search, send a success response, and catch errors. Only the extra query fields and the search itself differ per module.

## Key elements
- **`SearchControllerSpec<TSchema, TResult>`**: the per-entity config:
  - `entity`: the plural entity name, such as `'notes'`. It is used to build the operation name (`getNotes`).
  - `schema`: the Zod schema the merged input is validated against.
  - `extendInput?`: an optional overlay, `(input, request) => overlay`. It returns only the fields to overlay, not the whole merged object. It covers coercions and request-derived values, such as an admin check or picking one value from a multi-value query param.
  - `runSearch(parsed, request)`: the module's own async search.
- **`mergedSearchInput(request, extendInput?)`**: builds the pre-validation input.
  - It calls `readInput` with `surface: 'search'`, `stringArrays: ['id']` and `csvLists: ['sort']`, then spreads the `extendInput` overlay on top.
  - It is exported so the response cache can key on the same value the controller validates.
- **`createSearchController(spec)`**: returns an express handler wrapped in `namedHandler`, named via `operationName('get', entity)`.
  - It runs `mergedSearchInput`, then `parseBody(schema, merged, response)`. If parsing fails, `parseBody` has already sent a 422 and the handler returns.
  - On success it calls `runSearch`, then `successResponse`. Failures go to `catchAs(response, operation)`, which logs under the operation name and returns a 500.

## Relationships
- Uses `@infrastructure/http/controller` for `catchAs`, `namedHandler`, `operationName` and `parseBody`.
- Uses `@infrastructure/http/request` for `readInput`.
- Uses `@infrastructure/http/response` for `successResponse`.
- The module controllers import it to build their search handlers: notes (`get-notes`), orders (`get-orders`, `get-orders-export`, `get-purchase-holds`), payments (`get-payments`, `get-refunds`), products (`get-products`), tasks (`get-tasks`) and users (`get-users`).
- `tests/unit/infrastructure/surfaces/create-search-controller.test.ts` covers it.

## Notes
- `id` goes through `stringArrays`, not `ids`. `ids` collapses a repeated key to its first entry, which would turn `?id=a&id=b` into `?id=a` for a batch filter.
- `csvLists: ['sort']` splits only the query's CSV. A CSV `sort` in a POST body is not split, so the schema's enum rejects it.
- A GET request's body is never parsed (`src/app/security.ts`), so `request.body` is `undefined` there. Only `POST …/search` has a body.
- The operation name feeds stack traces, the request log line and the generated module-surface tables in `docs/modules/`.
- The input rules are documented in `docs/understand/request-input.md`.
