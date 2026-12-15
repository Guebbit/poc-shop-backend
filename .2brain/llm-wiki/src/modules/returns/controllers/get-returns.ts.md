---
source: src/modules/returns/controllers/get-returns.ts
source_sha256: 785d6c3bc01fc9663ccf6ed2787bddd312cc792b7450e277ac0c66d776da480b
context_sha256: f37d7f41b3c42951ef7272c87280301b122ecfe4e89aac765e7c95eb22699b17
generated_at: 2026-12-14T13:59:37.859387+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/controllers/get-returns.ts

## Purpose
Controller for `GET /returns`, which returns a page of returns, newest first unless `sort` says otherwise. Staff see every return. Other callers see only the returns on their own orders. The service decides this scoping from the caller's auth context, never from a query parameter.

## Key elements
- **`getReturns`**: the exported controller, built with `createListController`. Its config is:
  - `entity: 'returns'`.
  - `schema`: `ListReturnsQueryParams` (from `@api/schemas.zod`), extended with the infrastructure `pageSchema` and `pageSizeSchema` in place of the generated `page` and `pageSize`, then made `.partial()`. A missing `page` or `pageSize` therefore stays absent.
  - `input`: `sort` is split on commas (`csvLists`), and `proofOfSending` is read as a boolean (`booleans`).
  - `runList`: calls `returnService.listReturns(parsed, request.authContext!)`.

## Relationships
- `src/infrastructure/surfaces/create-list-controller.ts`: provides `createListController`, which handles the list-endpoint plumbing around this config.
- `src/infrastructure/http/schemas.ts`: provides `pageSchema` and `pageSizeSchema`, which replace the generated pagination fields.
- `src/modules/returns/services/index.ts`: provides `returnService`. Its `listReturns` does the querying and the per-caller scoping.
- `src/modules/returns/routes.ts`: the neighbor in the dependency graph that wires this controller to the route.

## Notes
- `request.authContext!` is a non-null assertion. It relies on the `isAuth` middleware having run earlier on the route.
- Access scoping must stay in the service. The controller passes the auth context through and applies no filtering of its own.
