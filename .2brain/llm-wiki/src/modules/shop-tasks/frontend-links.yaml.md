---
source: src/modules/shop-tasks/frontend-links.yaml
source_sha256: bcb542e3c0bdcaeba2f0cfdfffbc17dc7bf97db6c6be7fdb57aa5dc998fed90f
context_sha256: a07acdc9f4ccc27436ef0a31e2e0470a11b6ed3224bb7327c3090fbb8197cff9
generated_at: 2026-12-14T14:09:06.642859+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/frontend-links.yaml

## Purpose
Maps named staff-facing destinations to frontend URL path templates for the shop-tasks module. Per the file's comments, the eleven summary rows ("{n} things need you") each open a list filtered to what the row counts. The bell and the digest mail share these paths, so the two cannot drift.

## Key elements
All entries sit under the top-level `staffPages` key.

- **Detail pages (with `{id}` placeholder):**
  - `return`: `returns/{id}`
  - `order`: `orders/{id}`
- **Plain list pages:**
  - `inventory`: `inventory`
  - `salesPayments`: `sales/payments`
  - `heldAccounts`: `sales/held-accounts`
- **Summary-row links (filtered lists):**
  - `transfersDue`: `sales/payments?tab=awaiting`
  - `preordersLate`: `sales/preorders?tab=orders&fulfillment-late=true`
  - `deliveryHoldsOpen`: `sales/orders?fulfillmentStatus=on_hold`
  - `returnsAwaitingGoods`: `sales/returns?status=approved&proofOfSending=false`
  - `returnsProofGoodsLate`: `sales/returns?status=approved&proofOfSending=true`
  - `returnsUndecided`: `sales/returns?status=requested`
  - `lowStock`: `inventory?levels-lowOnly=true`
  - `unshipped`: `sales/orders?fulfillmentStatus=awaiting_shipment`
  - `awaitingTracking`: `sales/orders?status=shipped`
  - `undelivered`: `sales/orders?status=shipped`
  - `staleRefunds`: `sales/payments?tab=attention`

## Relationships
- Sits beside `src/modules/shop-tasks/module.yaml` in the same module. The file content shows no explicit reference to it, so I can't state how the two are wired together.

## Notes
- The query keys (e.g. `tab`, `status`, `fulfillmentStatus`, `levels-lowOnly`) are the ones the target list's own URL state reads. Changing them requires matching the list pages.
- Some rows open a list wider than the count. For example, `unshipped` covers every age.
- `awaitingTracking` and `undelivered` currently resolve to the identical URL (`sales/orders?status=shipped`).
- Paths are relative, with no leading slash or base URL.
