---
source: src/modules/shop-tasks/services/work-summary.ts
generated_at: 2026-12-19T12:10:26.261274+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/services/work-summary.ts

## Purpose
Computes the counts behind the staff navigation badges (open work waiting on each screen). Each count is read through the owning module's own list as the caller, so a badge and the screen it points to stay in agreement. The result only includes badges for screens the caller is allowed to open.

## Key elements
- `workSummary(caller)` (exported): Filters the badge list to those the caller may open, runs each badge's count in parallel, and returns the entries as a `ShopWorkSummary` object. A count of zero is returned as zero. A key is absent only when the caller cannot open that screen.
- `Badge` (internal interface): `key` (a key of `ShopWorkSummary`), `opens(caller)` (permission check), and `count(caller)` (async count).
- `BADGES`: The five badges, in navigation order:
  - `salesOrders`: orders with `fulfillmentStatus: 'awaiting_shipment'`, excluding deleted. Requires `display:Order`.
  - `salesPayments`: the sum of `count` across `paymentService.attentionCounts().items`. Requires `display:Payment`.
  - `returns`: returns with status `requested`. Requires `read:Return`.
  - `salesPreorders`: preorder fulfillment orders with `late: true`. Requires `display:Order`.
  - `inventory`: stock levels with `lowOnly: true`. Requires `read:StockLevel`.
- `mayOpen(action, subject)`: Builds an `opens` predicate. It calls `holds(callerForSubject(caller, subject), action, subject)`.
- `ONE_ROW` / `totalOf`: Requests a page size of 1 and reads `meta.totalItems`, so only the total is needed and not the rows.

## Relationships
- `src/kernel/ability.ts` (`holds`) and `src/kernel/permissions.ts` (`callerForSubject`, `ActionOn`, `PermissionSubject`) provide the permission checks that decide which badges appear.
- `src/types/auth-context.ts` relates to the `AuthContext` type used for the caller; `ShopWorkSummary` is the result type, both imported from `@types`.
- Reads from the `orderService`, `paymentService`, `returnService`, `deliveryService` and `inventoryService` exports of the `orders`, `payments`, `returns`, `delivery` and `inventory` modules (`src/modules/<module>/index.ts`). It uses the module index files, not their internals.
- `src/modules/shop-tasks/controllers/get-shop-work-summary.ts` is the related controller neighbor in the same module. `src/modules/shop-tasks/services/index.ts` sits alongside this file.

## Notes
- The orders badge calls `orderService.search` with only two arguments, using `orderService.callerScope(caller)`. A third argument carrying the caller context would fire an `orders_viewed` analytics event, and a badge refresh is not a person viewing orders.
- The gate is `display:Order` (and `display:Payment`), by name. `read:Order`, which every signed-in account holds, would not satisfy it.
- The payments and inventory counts do not use the caller. Payments uses `attentionCounts()` and inventory uses `listLevels` without a caller argument.
- `Object.fromEntries` is cast to `ShopWorkSummary` because it types its keys as `string`.
- See `docs/modules/shop-tasks-todos.md#the-nav-badge-summary` for the design background.
