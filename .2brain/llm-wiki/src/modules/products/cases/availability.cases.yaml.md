---
source: src/modules/products/cases/availability.cases.yaml
source_sha256: f8091a37e959f23832d6311ffe1c81a1bd1db8ab670298d789d9571788a1c3ee
context_sha256: 543a991afae58df9136daf091a9a09f4e68fc87260ecac53b613baf2eb43a2cb
generated_at: 2026-12-14T13:49:10.680702+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/cases/availability.cases.yaml

## Purpose
A table of test cases (fixtures) that specify what a shopper is told about one product's stock. Each case gives a product's settings and inventory counts and states the expected availability. Cases are judged at a fixed `now = 2026-10-12T10:00:00Z`, with 30 days promised when a backorder names no restock date. The outputs map to Google Merchant's `availability` and `availability_date` and to Shopify's `quantityAvailable`.

## Key elements
- **Rule order (first match wins):**
  1. Hidden, soft-deleted or off-sale gives `out_of_stock` with quantity 0.
  2. Before the release date (a preorder) gives `preorder` while the backorder allowance has room, and `quantityAvailable` equals that room. Otherwise it gives `out_of_stock`, 0.
  3. Units on the shelf give `in_stock`. While open to backorder, `quantityAvailable` is the shelf plus the room under the cap.
  4. An empty shelf that is open to backorder with room under the cap gives `backorder`, and `quantityAvailable` equals the room.
  5. Anything else gives `out_of_stock`, 0.
- **`cases` list:** each entry has `name`, `terms`, `counts` and `expect`.
- **`terms`:** the product's settings. All are optional: `active`, `purchasable`, `deleted`, `releaseDate`, `allowBackorder`, `restockDate`.
- **`counts`:** `available` is the shelf units nobody has claimed. `backorderLimit` is the cap on owed units, where `null` means no cap and absent means closed. `backordered` is the units already owed.
- **`expect`:** `availability`, an optional `availabilityDate` (only with `preorder` and `backorder`), and `quantityAvailable`.

## Relationships
The only graph neighbor is `src/modules/products/asyncapi.domain-events.yaml`. The case file doesn't reference it directly, so no specific interaction is visible here.

## Notes
- An absent `quantityAvailable` means "no limit" (no cap). `Infinity` is never published. `out_of_stock` is always exactly `quantityAvailable: 0`.
- `availabilityDate` is an instant. Each client shows it as the shop's calendar day.
- A backorder with no `restockDate` gets `availabilityDate` `2026-11-11T10:00:00.000Z`, which is now plus 30 days.
- A `restockDate` that has already passed makes an empty shelf `out_of_stock`. A shelf with units stays `in_stock` and reports only the shelf count.
- Off-sale is judged before the release date, so an off-sale preorder is `out_of_stock`.
- A preorder reads the room left in its allowance (`backorderLimit` minus `backordered`) and ignores shelf stock. With no allowance set it is `out_of_stock`. With `backorderLimit: null` it is a `preorder` with no limit.
