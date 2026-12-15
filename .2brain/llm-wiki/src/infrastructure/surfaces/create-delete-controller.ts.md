---
source: src/infrastructure/surfaces/create-delete-controller.ts
source_sha256: 6ac6e43f50b12cde4709fdb9b145a4794b5e216fbd8ab95837e6fc1b8cee0ff7
context_sha256: 61b3b240c818f39a6cc51dfa081e4c11db7aa6550c317dc08ac4dd86ee747a3a
generated_at: 2026-12-14T11:17:22.842708+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/surfaces/create-delete-controller.ts

## Purpose
A factory for the soft/hard delete controller shared by every module that exposes a `DELETE /x/:id` and `DELETE /x/:id/hard` pair. Each module keeps its own `delete-<entity>.ts` file, which is a single call to this factory and states only what differs per entity: name, service call, and not-found key. The returned handler carries the entity's name (e.g. `deleteOrder`), because stack traces and the generated `docs/modules/` tables print it.

## Key elements
- **`DeleteControllerSpec`** is the per-entity spec:
  - `entity`: lower-case singular name (`'note'`). It is used to derive the operation name (`deleteNote`) for the log line.
  - `remove(id, hardDelete, request)`: the service call, returning `Promise<ServiceResult<unknown>>`. `hardDelete` true destroys the row. False stamps `deletedAt`. It receives the raw `request` so the module can build its `CallerContext`. The service records its own audit row.
  - `notFoundKey`: the i18n key answered when the id matches nothing or is not an id.
- **`createDeleteController(spec)`** returns an express handler named via `namedHandler(operationName('delete', entity), ...)`. Per request, it:
  1. Reads the id from the path only, using `requireId(..., { surface: 'path' })`. A malformed id gives the same 404 as an unknown one.
  2. Merges `hardDelete` with `readInput(request, { surface: 'delete', anyTrue: ['hardDelete'] })`.
  3. Validates it with `parseBody(hardDeleteSchema, ...)`. On failure it sends a 422 and stops.
  4. Calls `remove` inside `withIfMatch(request, id, ...)`.
  5. Calls `refused(response, result)`, which sends the error envelope if the service refused. Otherwise it sends `noContentResponse`.
  6. Passes errors to `catchAs(response, operation)`.

## Relationships
- `src/infrastructure/http/controller.ts` supplies `namedHandler`, `operationName`, `parseBody`, `refused`, `catchAs` and the `ServiceResult` type.
- `src/infrastructure/http/ids.ts` supplies `requireId`.
- `src/infrastructure/http/request.ts` supplies `readInput`.
- `src/infrastructure/http/schemas.ts` supplies `hardDeleteSchema`.
- `src/infrastructure/http/preconditions.ts` supplies `withIfMatch`, which applies the `If-Match` fence.
- `src/infrastructure/http/response.ts` supplies `noContentResponse`.
- `src/modules/orders/controllers/delete-orders.ts`, `src/modules/products/controllers/delete-products.ts` and `src/modules/users/controllers/delete-users.ts` are the per-module callers of this factory.
- `src/modules/users/tests/integration/erasure-held-jobs.test.ts` is related through the graph. The file content shows no direct interaction with it.

## Notes
- `hardDelete` is OR'd across sources (path segment via `routeFlag`, or the query) instead of following surface precedence. Any true wins, and all false or absent defaults to false. Any undecodable value gives a 422. This keeps a default `false` from outvoting a deliberate `true` sent on another transport.
- The id is never read from a body (RFC 9110 §9.3.5).
- A valid `false` is not `undefined`, so the handler only stops early when `parseBody` has already sent a 422.
- Without an `If-Match` header, `withIfMatch` just runs `remove()`.
- A successful delete returns a no-content response, with no body.
- It is the delete counterpart of `createUpdateController`, whose `update` takes the raw request in the same way.
