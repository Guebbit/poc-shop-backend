---
source: src/modules/shop-tasks/services/work-summary.ts
source_sha256: 1ed96f850f76f1e16ebcb74df84048791a1c09d151e8c59ecb77a76766c0dde7
context_sha256: e9d499c4d3a414fd0319aeb330bdfb47051b88d6b72209d37c9346e18c3aee06
generated_at: 2026-12-14T14:11:30.076696+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/services/work-summary.ts

## Purpose
Computes the counts behind the staff navigation badges (open work waiting on each screen). Each count is read through the owning module's own list service as the caller, so a badge and the screen it points to stay consistent. Only badges for screens the caller is allowed to open are included.

## Key elements
- `workSummary(caller)` — the sole export. Filters `BADGES` to those whose `opens(caller)` is true, runs each `count(caller)` in parallel, and returns the results as a `ShopWorkSummary` via `Object.fromEntries`. A key is present only when permitted; a zero count is returned as `0`.
- `Badge` (internal interface) — `key` (a `keyof ShopWorkSummary`), `opens` (permission check), and `count` (async count).
- `BADGES` — the five badges, in navigation order:
  - `salesOrders`: orders with `fulfillmentStatus: 'awaiting_shipment'`, deleted excluded. Gate: `display:Order`.
  - `salesPayments`: length of `paymentService.listAttention()` items. Gate: `display:Payment`.
  - `returns`: returns with `status: 'requested'`. Gate: `read:Return`.
  - `salesPreorders`: preorder fulfillment orders with `late: true`. Gate: `display:Order`.
  - `inventory`: stock levels with `lowOnly: true`. Gate: `read:StockLevel`.
- `mayOpen(action, subject)` — builds an `opens` predicate using `holds(callerForSubject(caller, subject), action, subject)`.
- `ONE_ROW` / `totalOf` — request `pageSize: 1` and read `meta.totalItems` as the count, so no full list is fetched.

## Relationships
- `src/kernel/ability.ts` — provides `holds`, used for the permission check.
- `src/kernel/permissions.ts` — provides `callerForSubject` and the `ActionOn` / `PermissionSubject` types.
- `src/modules/orders`, `delivery`, `payments`, `returns`, `inventory` (via their `index.ts`) — supply `orderService`, `deliveryService`, `paymentService`, `returnService` and `inventoryService`, which are the data sources for the counts.
- `src/types/auth-context.ts` — `AuthContext` is the caller type; `ShopWorkSummary` is the result type, imported from `@types`.
- `src/modules/shop-tasks/controllers/get-shop-work-summary.ts` — the neighboring controller for this endpoint.
- `src/modules/shop-tasks/services/index.ts` — the services barrel for the module.

## Notes
- The gate for orders and payments is `display:*`, not `read:*`. The `read:Order` permission is held by every signed-in account and would not restrict access.
- `orderService.search` is deliberately called without a third (caller context) argument. Passing one would fire an `orders_viewed` analytics event, and a badge refresh is not a person viewing orders. Scope comes from `orderService.callerScope(caller)` instead.
- `salesPayments` is the only badge that counts `items.length` of its list rather than `meta.totalItems`. It also ignores `caller` for its count.
- The `as ShopWorkSummary` cast exists because `Object.fromEntries` types its keys as `string`.
- Further documentation is referenced at `docs/modules/shop-tasks-todos.md#the-nav-badge-summary`.
