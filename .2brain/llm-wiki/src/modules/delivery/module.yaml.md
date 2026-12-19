---
source: src/modules/delivery/module.yaml
source_sha256: 10c8dcc64ac5f6a872698a690738b56b2108c95db47635433969a6d3793777e1
context_sha256: f3a04b6033f1b93edc2ca24b883778153980e9b05508712ca09fc8b33d3a79b0
generated_at: 2026-12-19T11:28:40.819007+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/module.yaml

## Purpose
Module manifest for the `delivery` module. It declares the module's summary, subdomain, tags, the modules it depends on, and the scheduled background jobs it owns. The summary describes the scope: shipping rates as pure rules, fulfillment orders, staff actions on shipments (cut, record arrival, report lost, hold or release a fulfillment order), and what a late preorder owes its buyer.

## Key elements
- `summary`: one-line description of the module's responsibilities.
- `subdomain: supporting`: classifies the module as a supporting subdomain.
- `tags: [tier:shop]`: places the module in the shop tier.
- `dependsOn`: declared dependencies, with the reason for each:
  - `inventory`: the event a stock allocation announces, which releases a held fulfillment order.
  - `orders`: fulfillment orders and shipments are about an order.
  - `products`: the event a moved release date announces (buyers who already paid are told), and the dates the staff preview reads.
  - `shop`: the currency a rate is quoted in.
- `jobs`:
  - `reapDelivery` (`reap:delivery`, cron `11 2 * * *`): unsets a fulfillment order's hold note and a shipment's loss note once they have not changed for their retention window.
  - `sweepPreorders` (`sweep:preorders`, cron `20 2 * * *`): tells the buyer of a preorder whose expected date is a day away or gone, with the goods still not here, that it will miss the date, once. It asks nothing and cancels nothing.

## Relationships
- `src/modules/delivery/module.ts` is the code-side counterpart. The job names and dependencies declared here describe what that module implements. The manifest does not show how they are wired.
- `src/modules/delivery/openapi.yaml` sits beside it as the module's API description. The manifest itself has no reference to it. The staff actions in the summary are presumably the operations it covers.

## Notes
- Both jobs run daily in the early morning, `reapDelivery` at 02:11 and `sweepPreorders` at 02:20. A comment in the file says the sweep looks a day ahead and is idempotent, so a daily run is enough.
- The sweep notifies each buyer only once. It only informs; it does not cancel or ask the buyer anything.
