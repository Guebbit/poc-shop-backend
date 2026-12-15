---
source: src/infrastructure/surfaces/create-item-controller.ts
source_sha256: 6f86103e0915d036ba903c525f21794d9127db53385c3dbaa9b35c959e3b7883
context_sha256: d2207e4613edb2182c4a82d9178aa2e39d6d937ed3f16a011e10e0798017abd8
generated_at: 2026-12-14T11:17:38.178873+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/surfaces/create-item-controller.ts

## Purpose
Provides a shared factory for a module's "read-one" (GET by path id) Express controller. It centralizes the API contract that a malformed id answers the same way as an unknown one (404 with the module's own i18n key), so that decision has one place to live instead of being repeated inline in each module.

## Key elements
- **`ItemControllerSpec`** – the per-entity configuration:
  - `entity`: lower-case singular name (e.g. `'note'`). It is used to build the operation name (`getNoteItem`), which appears in logs, stack traces and the generated `docs/modules/` tables.
  - `fetch(id, request)`: returns a `Promise<unknown>`. It receives the request so the module can apply caller-based visibility (e.g. `callerScope` or `requirePermission`). A miss is `null`, `undefined` or `void`. The controller never inspects the row.
  - `notFoundKey`: the i18n key used for the 404 message.
- **`createItemController(spec)`** – returns an Express handler built with `namedHandler`. Its flow is:
  1. `requireId` validates the path id. If it is not a valid id, the helper answers 404 with `notFoundKey` and the handler stops before the database is queried.
  2. `fetch(id, request)` is called.
  3. A falsy result gets `rejectResponse(response, 404, [t(notFoundKey)])`.
  4. Otherwise `setEtag(response, item)` is called, then `successResponse(response, item)`.
  5. Any error goes to `catchAs(response, operation)`.

## Relationships
- Uses `src/infrastructure/http/controller.ts` for `operationName`, `namedHandler` and `catchAs`. These supply the handler naming and the error handling that replaces inline database-error handling.
- Uses `src/infrastructure/http/ids.ts` (`requireId`) for id validation.
- Uses `src/infrastructure/http/preconditions.ts` (`setEtag`) to set the version that an edit form later sends back as `If-Match`.
- Uses `src/infrastructure/http/response.ts` (`rejectResponse`, `successResponse`) to write the response.
- Uses `src/infrastructure/i18n/index.ts` (`t`) to translate `notFoundKey`. The `src/infrastructure/i18n/context.ts` file is a neighbor in the graph, but this file doesn't use it directly.
- Consumed by the module read-one controllers `src/modules/notes/controllers/get-note.ts`, `src/modules/products/controllers/get-product.ts`, `src/modules/users/controllers/get-user.ts` and `src/modules/webhooks/controllers/get-subscription.ts`. These supply the entity, fetch and not-found key.
- Covered by `tests/unit/infrastructure/surfaces/create-item-controller.test.ts`.

## Notes
- `fetch` should signal a miss by resolving to a falsy value, not by throwing. Throws and rejections are handled as errors by `catchAs`.
- Any falsy item counts as not found, because the check is `!item`.
- The ETag is computed from the returned item through `setEtag`. This file does not define how.
