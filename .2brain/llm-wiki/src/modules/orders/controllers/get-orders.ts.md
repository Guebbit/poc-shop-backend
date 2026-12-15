---
source: src/modules/orders/controllers/get-orders.ts
source_sha256: 91d5dc80960b327e8ea5f22f53e1cf827004479153cc82616107b63b14dba1df
context_sha256: 7e5e1c208376cc18491a55c00d3687d08d21ecd81ea318a1e59b14307322178f
generated_at: 2026-12-14T13:18:50.699034+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/controllers/get-orders.ts

## Purpose
Search/list controller for orders (`GET /orders`). It is thin wiring onto the shared `createSearchController` factory, and it scopes results to what the calling user is allowed to see.

## Key elements
- **`searchOrdersQuerySchema`**: extends the generated `SearchOrdersBody` schema with `page` and `pageSize` from `@infrastructure/http/schemas`. These coerce query-string text, and an absent value stays absent so `normalizePagination` can default it.
- **`honourUserIdFilter(input, request)`**: returns `{ userId }`. It passes through `input.userId` only if the caller holds `display:Order`. Otherwise `userId` is `undefined`. It is exported so the export controller can reuse it.
- **`getOrders`**: the controller, built with `createSearchController`. It is configured with:
  - `entity: 'orders'`
  - `schema: searchOrdersQuerySchema`
  - `extendInput: honourUserIdFilter`
  - `runSearch`, which calls `orderService.search(parsed, orderService.callerScope(request.authContext), callerContextOf(request))`. It then passes the page through `orderService.withListActions(page, request.authContext)`.

## Relationships
- **`src/infrastructure/surfaces/create-search-controller.ts`**: supplies the factory that `getOrders` is built from.
- **`src/infrastructure/http/schemas.ts`**: provides `pageSchema` and `pageSizeSchema`.
- **`src/infrastructure/http/request.ts`**: provides `callerContextOf`, which builds the caller context passed to the search.
- **`src/kernel/permissions.ts`**: `callerForSubject` resolves the caller for the `Order` subject.
- **`src/kernel/ability.ts`**: `heldRules` returns the rules the caller holds. `honourUserIdFilter` checks that set for `display:Order`.
- **`src/modules/orders/services/index.ts`**: provides `orderService`, whose `search`, `callerScope` and `withListActions` are used here.
- **`src/modules/orders/controllers/get-orders-export.ts`**: reuses `honourUserIdFilter` so the export filters by the same rule.
- **`src/modules/orders/routes.ts`**: the routes module that this controller serves (`GET /orders`).

## Notes
- A caller with only `read:Order` is scoped to their own orders, and any `userId` filter they send is ignored. `display:Order` reads every order. Scoping is enforced by `orderService.callerScope`.
- The `display:Order` check asks the held rule keys (`heldRules`) rather than CASL. CASL's `holds` would also return true for `read:Order`, because both are `read` on `Order`.
- If `request.authContext` is missing, `honourUserIdFilter` drops `userId`.
