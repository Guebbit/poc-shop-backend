---
source: src/modules/products/cases/availability.cases.yaml
source_sha256: f8091a37e959f23832d6311ffe1c81a1bd1db8ab670298d789d9571788a1c3ee
context_sha256: 620b26c40176794c02becffd4c7f926907bc193c554c1f41ec5f12f810e952e4
generated_at: 2026-12-19T12:04:21.622860+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/cases/availability.cases.yaml

## Purpose
A table of test cases that pins down what a shopper is told about one product's stock. Each case maps product settings (`terms`) and inventory levels (`counts`) to the expected outcome (`expect`). The outcomes are Google Merchant's `availability` and `availability_date`, plus Shopify's `quantityAvailable`. Every case is judged at a fixed clock of `now = 2026-10-12T10:00:00Z`, and a backorder with no restock date is promised 30 days out.

## Key elements
- **Rule order (first match wins):**
  1. Hidden, soft-deleted or off-sale products are `out_of_stock` with quantity 0.
  2. Before the release date (a preorder), the result is `preorder` while the allowance has room, and `quantityAvailable` is that room. Otherwise it is `out_of_stock`.
  3. If there are units on the shelf, the result is `in_stock`. Quantity is the shelf count, plus the room under the cap when backorder is open.
  4. An empty shelf that is open to backorder with room under the cap gives `backorder`, and quantity is the room.
  5. Anything else is `out_of_stock`.
- **`cases` list:** each entry has `name`, `terms`, `counts` and `expect`.
- **`terms`:** optional product settings: `active`, `purchasable`, `deleted`, `releaseDate`, `allowBackorder`, `restockDate`.
- **`counts`:** `available` is the unclaimed shelf units. `backorderLimit` is the cap on owed units: a number, `null` for no cap, or absent for closed. `backordered` is the units already owed.
- **`expect`:** `availability`, `availabilityDate` (only for `preorder` and `backorder`), and `quantityAvailable`.
- **Covered scenarios:**
  - Plain shelf stock, and empty shelf.
  - Hidden, deleted and off-sale products.
  - Preorders: room left, full allowance, no allowance set, uncapped, and off-sale preorder.
  - Released products.
  - Backorders: open with room, with a restock date, uncapped, cap full, and restock date passed.
  - Shelf units combined with an open backorder.

## Relationships
The neighbor `src/modules/products/openapi.yaml` is the API spec for the products module. These cases describe the availability values and quantities that the API exposes. The file content itself contains no reference to that spec, and I can't see how the two are wired together.

## Notes
- An **absent** `quantityAvailable` in `expect` means "no limit" (no cap). `Infinity` is never published.
- `out_of_stock` is exactly `quantityAvailable: 0`.
- A preorder reports the room left in its allowance, never the shelf count, even when the shelf has units. With no `backorderLimit` set at all, a preorder is `out_of_stock`. With `backorderLimit: null`, it is an uncapped `preorder`.
- Off-sale is judged before the release date, so an off-sale preorder is `out_of_stock`.
- A passed `restockDate` blocks `backorder` and the room it would add. Shelf units still sell, but only the shelf count.
- With no `restockDate`, a backorder's `availabilityDate` is now plus 30 days (`2026-11-11T10:00:00.000Z`).
- `availabilityDate` is an instant. Each client shows it as the shop's calendar day.
