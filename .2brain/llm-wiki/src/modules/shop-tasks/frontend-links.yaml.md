---
source: src/modules/shop-tasks/frontend-links.yaml
source_sha256: d3eced1b3c193a72cf540812382998c4e7a45c5dac31cb81b5986e49e90e3613
context_sha256: 1b573cd0427c51543905e9765c71619db3094ddc5af2912ebe0e30240b8e2a03
generated_at: 2026-12-19T12:09:03.980071+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/frontend-links.yaml

## Purpose
Central YAML map of frontend route paths used by the shop-tasks module to link staff to admin pages. Under `staffPages`, each key names a destination and maps to a relative path, optionally with query parameters that pre-filter a list. A comment in the file says the bell and the digest mail share these links, so the two cannot drift.

## Key elements
All entries live under the top-level `staffPages` key.

**Plain pages**
- `return`: `returns/{id}`
- `order`: `orders/{id}`
- `inventory`: `inventory`
- `salesPayments`: `sales/payments`
- `heldAccounts`: `sales/held-accounts`
- `taxRules`: `tax-rules`

`{id}` is a placeholder for a record id.

**Summary-row links** (the eleven "{n} things need you" rows, each opening a filtered list)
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
- Its only graph neighbor is `src/modules/shop-tasks/module.ts`. The file content doesn't show how that module loads or uses this YAML.

## Notes
- Query keys must match the ones each list page reads from its own URL state, as the file's comment states.
- Some rows open a list wider than the count they represent. For example, `unshipped` covers every age.
- `awaitingTracking` and `undelivered` currently resolve to the same URL (`sales/orders?status=shipped`).
- Paths are relative (no leading slash or host).
- Query-key styles vary between entries, for example `fulfillment-late`, `fulfillmentStatus` and `levels-lowOnly`. Copy them exactly.
