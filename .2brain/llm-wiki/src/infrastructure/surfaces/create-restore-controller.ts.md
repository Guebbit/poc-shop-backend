---
source: src/infrastructure/surfaces/create-restore-controller.ts
source_sha256: eb2f84ac02dd493cb57a14c0f663cd3d83f2de0a10c783c0c5dbef25b7ad090c
context_sha256: dd13f48d57a2e0469881376fcb21556025ecaa0a73c9ae99b93e47f596517065
generated_at: 2026-12-14T11:18:00.974404+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/surfaces/create-restore-controller.ts

## Purpose
Provides a shared factory for the `POST /x/:id/restore` endpoint, which undoes a soft-delete. It is a separate verb from `DELETE` because `DELETE` must be safe to repeat (RFC 9110 §9.2.2), so a retried `DELETE` can never bring a record back. Every module whose `DELETE /x/:id` soft-deletes uses this factory.

## Key elements
- **`RestoreControllerSpec<TRow>`**: the per-entity configuration interface:
  - `entity`: lower-case singular name (e.g. `'note'`). It names the operation and the log line.
  - `restore(id, request)`: the service call. It returns a `ServiceResult<TRow>`: 404 when the row is absent, 409 when it is not soft-deleted, otherwise the restored row. It receives the raw `request` so the module can build its own `CallerContext`. The service records its own audit row.
  - `present(row, request)`: projects the restored row into the entity's contract shape, the same projection its reads use. It may return a value or a promise.
  - `notFoundKey`: i18n key answered when the id matches nothing or is not a valid id.
  - `basePath`: the collection path (e.g. `'/notes'`). `<basePath>/<id>` becomes the `Content-Location`.
- **`createRestoreController(spec)`**: returns an Express handler named via `namedHandler` as `restore<Entity>` (e.g. `restoreOrder`). Its flow is:
  1. `requireId` reads `:id`. A malformed id answers as not found and stops.
  2. `restore(id, request)` runs.
  3. `refused(response, result)` sends the error envelope (404 or 409) and stops if the service refused.
  4. `present` shapes the row.
  5. `answerAsResource` sets the row's real tag and the resource's location.
  6. `successResponse(..., 200)` sends the result.

  Rejections go through `catchAs(response, operation)`.

## Relationships
- Imports from `@infrastructure/http/controller`: `catchAs`, `namedHandler`, `operationName`, `refused` and the `ServiceResult` type.
- Imports `requireId` from `@infrastructure/http/ids`.
- Imports `answerAsResource` from `@infrastructure/http/preconditions`.
- Imports `successResponse` from `@infrastructure/http/response`.
- The module controllers `post-order-restore.ts`, `post-product-restore.ts` and `post-user-restore.ts` are neighbors in the graph. They are the per-module restore controllers this factory serves, each supplying its own spec.

## Notes
- On success the response is 200 with the presented row. It is not 204.
- `createUpdateController`'s `update` follows the same convention of taking the raw `request` and letting the service audit.
- Further reading, referenced in the source: `docs/understand/request-flow.md`.
