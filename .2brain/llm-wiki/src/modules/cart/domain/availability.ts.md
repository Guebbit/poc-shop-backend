---
source: src/modules/cart/domain/availability.ts
source_sha256: 0a346d64a210708f21b99de809ee20cb08120e2cb06405acc3d731c375aef8c3
context_sha256: d2ab77dc5a6733c6a946221305a5ef3466843227e888a2bfac3988e3c96dd3bd
generated_at: 2026-12-14T12:18:05.451241+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/domain/availability.ts

## Purpose
Pure domain rule that decides what a cart line can do right now (`LineAvailability`), judged inside the cart only. Checkout's pre-flight reads it to decide whether to refuse a line. The type is not sent over the wire. A cart line carries the product's own answer instead.

## Key elements
- `LineAvailability`: union of `'in_stock' | 'preorder' | 'backorder' | 'insufficient_stock' | 'out_of_stock' | 'unavailable' | 'removed'`.
- `AvailabilityProduct`: the joined-product fields the rule reads. All are optional: `active`, `purchasable`, `deletedAt`, `preorder`, `backorder`.
- `AvailabilityFacts`: the input to the rule.
  - `product`: may be `null` or absent when the lookup found nothing (hard-deleted).
  - `available`: ledger units for sale. Absent reads as none.
  - `shelf`: optional. Units on the shelf alone, read only for backorder products.
  - `quantity`: units the line holds.
- `lineAvailability(facts)`: first match wins, in this order:
  1. `removed`: no product, `active === false`, or `deletedAt` set.
  2. `unavailable`: `purchasable === false`.
  3. `out_of_stock`: `available` is 0, null or absent.
  4. `insufficient_stock`: `!fitsStock(quantity, available)`.
  5. `preorder`: `product.preorder` is set.
  6. `backorder`: `product.backorder` is set and `quantity > (shelf ?? 0)`.
  7. `in_stock`: everything else.
- `isBuyable(availability)`: a type guard that returns `true` for `in_stock`, `preorder` and `backorder`.

## Relationships
- Imports `fitsStock` from `./stock` for the quantity-vs-available check.
- The neighbors `index.ts`, `rules.ts`, `preorder.ts` and the unit test `line-availability.test.ts` are related in the dependency graph. This file's content doesn't show how they use it.
- The header comment names checkout's pre-flight as the consumer. It refers to `CART_PRODUCT_UNAVAILABLE`, which checkout uses for `removed`.

## Notes
- For a preorder, `available` is the remaining preorder allowance. So `out_of_stock` on a preorder means the allowance is full, not that the shelf is empty.
- For a backorder product, `available` is shelf plus backorder room. `shelf` is what separates `backorder` from `in_stock`.
- `removed` is not buyable, but checkout reports it separately with `CART_PRODUCT_UNAVAILABLE`.
- Both functions are pure. They do no I/O.
