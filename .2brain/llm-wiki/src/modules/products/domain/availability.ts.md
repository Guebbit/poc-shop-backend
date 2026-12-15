---
source: src/modules/products/domain/availability.ts
source_sha256: dffe4d3d440f0a8ea08acf0e82e248707a232045e18eaa76b59e65bddf2c82b1
context_sha256: 7115de30462dc4cf0de0ddc7281e06dd38d547973cd1b4e6a4cf641cd971e0b8
generated_at: 2026-12-14T13:50:22.763862+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/domain/availability.ts

## Purpose
Pure domain logic that decides what a shopper is told about a product's stock, using Google Merchant's vocabulary (`availability`, `availabilityDate`) plus Shopify-style `quantityAvailable`. It combines the product's own settings (terms) with inventory's counts. The clock and the default backorder promise are passed in, so the module has no side effects and imports no other module.

## Key elements
- `Availability`: union `'in_stock' | 'out_of_stock' | 'preorder' | 'backorder'`. `out_of_stock` covers every "cannot be ordered" case.
- `AvailabilityTerms`: extends `PreorderFacts` with `allowBackorder`, `restockDate` and `deletedAt`. These are staff-edited settings.
- `AvailabilityCounts`: `available` (on hand minus reserved), `backorderLimit` (`null` means no cap, absent means closed) and `backordered` (units already owed).
- `AvailabilityFacts`: the result, with `availability`, optional `availabilityDate` (only for preorder or backorder) and optional `quantityAvailable`. `quantityAvailable` is `0` exactly when the product is out of stock. When absent it means no limit. `Infinity` is never returned.
- `roomLeft` (private): units the cap still allows, or `undefined` when there is no cap. Absent counts read as closed.
- `availabilityOf(terms, counts, now, promiseDays)`: the single entry point. Its decision order is:
  1. Deleted, `active === false` or `purchasable === false` gives `out_of_stock` with quantity 0.
  2. If `isPreorder`, it returns `preorder` with `availabilityDate = releaseDate` when the allowance has room and a `releaseDate` exists. Otherwise it returns `out_of_stock`. Quantity is the cap room, or absent when uncapped.
  3. If `available > 0`, it returns `in_stock`. Quantity is the shelf, plus the cap room when the product is open to backorder. It is absent when open with no cap.
  4. If the preorder allowance has room and `isBackorder` is true, it returns `backorder`. The date is `restockDate`, or `now + promiseDays * DAY_MS`.
  5. Otherwise it returns `out_of_stock` with quantity 0.

## Relationships
- `@domain-primitives/time` (`src/domain-primitives/time.ts`): supplies `DAY_MS` for the default backorder date.
- `./preorder` (`preorder.ts`): supplies `isPreorder` and the `PreorderFacts` type that `AvailabilityTerms` extends. That type is where `active`, `purchasable` and `releaseDate` come from.
- `./backorder` (`backorder.ts`): supplies `isBackorder`, which tells whether the product is open to backorder at `now`.
- `./stock` (`stock.ts`): supplies `preorderAllowanceLeft`, used as the gate for both preorder and backorder.
- `src/modules/inventory/services/availability.ts`: the inventory-side availability reads. Inventory owns the counts that feed `AvailabilityCounts`.
- `src/modules/products/domain/index.ts`: the domain barrel that groups these exports.
- `availability.test.ts` and `availability-conformance.test.ts` (under `src/modules/products/tests/unit/`): unit and conformance tests for this logic.

## Notes
- The backorder branch gates on `preorderAllowanceLeft(...) > 0`, not on `roomLeft`. `roomLeft` is used only to compute `quantityAvailable`, because `preorderAllowanceLeft` returns a 999 999 stand-in for "no cap" that a shopper could read.
- Cap room is added to `quantityAvailable` only while `isBackorder` is true. A closed product sells only its shelf.
- `promiseDays` is a parameter because this layer imports no module. The header names the shop's `BACKORDER_PROMISE_DAYS` as the source.
- `availabilityDate` is an instant. The caller shows it as the shop's calendar day.
