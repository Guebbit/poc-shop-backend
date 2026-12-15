---
source: src/modules/users/controllers/get-users.ts
source_sha256: aaa18fbae3b7daf6ef1178d144676316cd224c3c9592de7e5da9069ca41cceea
context_sha256: ec2096a8312b8ff0a5982bc1fd0a317d8086a5849672947455db143d4dd5ed09
generated_at: 2026-12-14T14:33:56.642286+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/controllers/get-users.ts

## Purpose
Controller for `GET /users` and `POST /users/search`: admin-only listing and search of users, driven by query parameters or a request body. It runs the search and turns the results into list rows for the admin table.

## Key elements
- `getUsers`: the exported controller, built with `createSearchController` for entity `'users'`.
  - `runSearch` calls `userService.search(parsed)`.
  - It then passes the items and the caller to `userService.toUserListItems`.
  - It returns `{ items: UserListItem[]; meta: PaginatedMeta }`, with `meta` passed through unchanged.
- `searchUsersQuerySchema` (module-private): extends the generated `SearchUsersBody` with `page`, `pageSize` and `active`. These are coerced from query-string text, because GET sends them as strings rather than JSON types.

## Relationships
- `src/infrastructure/surfaces/create-search-controller.ts`: supplies the factory that `getUsers` is built with. The file passes it `entity`, `schema` and `runSearch`.
- `src/infrastructure/http/schemas.ts`: provides `pageSchema`, `pageSizeSchema` and `optionalBooleanSchema`, shared so all search endpoints agree on what is legal.
- `src/infrastructure/http/request.ts`: `callerContextOf(request).caller` supplies the caller whose rank decides each row's `actions`.
- `src/modules/users/services/index.ts`: provides `userService`, with `search` and `toUserListItems`.
- `src/infrastructure/persistence/search.ts`: provides the `PaginatedMeta` type for the result.
- `src/types/index.ts`: provides the `UserListItem` type.
- `src/modules/users/routes.ts`: not imported by this file. From the file's header, it is presumably where the controller is attached to `GET /users` and `POST /users/search`.

## Notes
- Absent `page`, `pageSize` and `active` stay absent after parsing. `normalizePagination` owns the defaults, not this schema.
- Rows are list items, not full user records. The current role and the `actions` allowed for the caller are read fresh by `toUserListItems`, batched per page. `applyUserTransform`'s document serialization has no role to offer.
- The code comments say the caller is always set because the route sits behind `requirePermission`. This file does not check permissions itself.
- Further detail is in `docs/modules/users.md#the-list-row`.
