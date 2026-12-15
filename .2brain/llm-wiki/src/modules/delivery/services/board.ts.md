---
source: src/modules/delivery/services/board.ts
source_sha256: f971898dd8727df20ab34d73cf3d408c2969018e901cdfb28ffd23b7e0ec089d
context_sha256: 75e56bc0b573ce94baa057acb945a0c3cd96f6c572598ca99207f0d760e69dbf
generated_at: 2026-12-14T12:31:48.026143+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/board.ts

## Purpose
Implements the read side of the admin's preorder board. `delivery` owns the dates, consent state and hold, so it answers two queries: a page of preorder fulfillment orders (with buyer and payment info) and a page of per-product preorder unit counts. Buyer and `paidAt` data come from `orders` in one batched read per page. Read scope is enforced in the query itself, not at the route.

## Key elements
- `BoardQuery`: the list route's input. It extends `PaginationInput` with optional `cause`, `state`, `productId`, `late` and `dueWithin`.
- `listPreorderFulfillmentOrders(query, authContext, now?)`: returns `{ items, meta }`, earliest expected first.
  - It strips the paging fields from the query and treats the rest as filters.
  - It adds the caller's `orderIds` scope, then calls `fulfillmentOrderRepository.searchBoard`.
  - It then fetches order briefs and shipments in parallel.
  - Each row goes through `presentPreorderFulfillmentOrder`, along with the brief, a delivered flag and `now`.
- `summarizePreorders(query, authContext, now?)`: returns `{ items, meta }` of per-product unit counts, earliest promise first. It takes only `productId`, `page` and `pageSize`. It calls `fulfillmentOrderRepository.summarizeProducts` and presents rows with `presentProductSummary`.
- `readableOrders(authContext)` (private): resolves the caller's order scope. Its return values are:
  - `undefined` means all orders. This applies to callers holding `display:Order`.
  - `[]` means no orders. This applies when there is no `authContext`.
  - Otherwise it returns the caller's own order ids from `orderService.ownLiveOrderIds`.
- `isDelivered(fulfillmentOrder, shipped)` (private): true only if the fulfillment order is `closed`, it has at least one shipment, and every shipment has status `delivered`.

## Relationships
- `@kernel/permissions` (`callerForSubject`) and `@kernel/ability` (`heldRules`): used to check whether the caller holds `display:Order`.
- `@modules/orders` (`orderService`): supplies `ownLiveOrderIds` and `orderBriefsByIds`.
- `../repository`: provides `fulfillmentOrderRepository` (`searchBoard`, `summarizeProducts`), `shipmentRepository` (used to load shipments for the page's fulfillment orders), and the `BoardFilters` type.
- `../presenter`: shapes the output rows.
- `../model`: supplies the `FulfillmentOrderDocument` type.
- `@infrastructure/persistence/search`: supplies `normalizePagination` and `buildPaginatedMeta`.
- `@types`: supplies `AuthContext`, the board DTO types, and the `FulfillmentOrderStatus` enum.

## Notes
- The route only checks `read:Order`, which every signed-in account holds. The real scoping happens here: staff holding `display:Order` see every row, and everyone else sees only their own orders.
- An unauthenticated or id-less caller gets an empty `orderIds` list, so no orders are readable.
- `now` is injectable so tests can fix the time used by `late` and `dueWithin`.
- Page and pageSize are separated from the filters before the repository call. Pagination is passed as `skip` and `limit`.
