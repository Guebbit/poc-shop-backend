---
source: src/modules/delivery/module.yaml
source_sha256: 10c8dcc64ac5f6a872698a690738b56b2108c95db47635433969a6d3793777e1
context_sha256: ea762391619371186c39093a8ccb879f99ede42845661795f87d33d000361f0c
generated_at: 2026-12-14T12:30:54.118127+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/module.yaml

## Purpose
Module manifest for the `delivery` module. It declares the module's summary, subdomain, tags, the modules it depends on, and the two scheduled jobs it owns. The summary describes the module's scope: shipping rates as pure rules, fulfillment orders, staff actions on shipments (cut, record arrival, report lost, hold/release a fulfillment order), and what a late preorder owes its buyer.

## Key elements
- `subdomain: supporting` and `tags: [tier:shop]` classify the module.
- `dependsOn` lists the modules it may use:
  - `inventory`: the event a stock allocation announces, which releases a held fulfillment order.
  - `orders`: fulfillment orders and shipments are about an order.
  - `products`: the event a moved release date announces, which tells buyers who already paid. It also supplies the dates the staff preview reads.
  - `shop`: the currency a rate is quoted in.
- `jobs.reapDelivery` (`reap:delivery`, cron `11 2 * * *`): unsets a fulfillment order's hold note and a shipment's loss note once they have not changed for their retention window.
- `jobs.sweepPreorders` (`sweep:preorders`, cron `20 2 * * *`): tells the buyer of a preorder that it will miss its date, once. It applies when the expected date is a day away or gone and the goods are still not here. It asks nothing and cancels nothing. It runs daily, looks a day ahead, and is idempotent.

## Relationships
- `src/modules/delivery/module.ts` is the code side of this manifest. The job names and the module's behavior declared here are presumably implemented there.
- `src/modules/cart/module.ts` is a graph neighbor. This file doesn't list `cart` in `dependsOn`, so no dependency is declared in the manifest.

## Notes
- Both jobs run in the early morning, 02:11 and 02:20 (cron `11 2 * * *` and `20 2 * * *`).
- `cart` is not among the declared `dependsOn` entries.
