---
source: src/modules/products/tests/unit/availability.test.ts
source_sha256: 6a5c216fe802dc29e99062a4a3f5a4519cf9b831064aa6ce91b041bdc0d21478
context_sha256: 1fff0d5d107144deea427fbee1f169a98e5bca911a33bea37dc2752a80c01df4
generated_at: 2026-12-14T13:58:16.687534+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/unit/availability.test.ts

## Purpose
Unit tests for `availabilityOf` from the products domain. That function derives Google Merchant's `availability` and `availabilityDate` from a product's settings ("terms") and its inventory counts. It is pure, so every case runs against a fixed clock (`NOW`) and a fixed promise window.

## Key elements
- **Constants**: `PROMISE_DAYS = 30` (days promised when a backorder has no restock date), `NOW` (2026-10-12T10:00Z), `LATER` (after NOW) and `EARLIER` (before NOW).
- **Table-driven `it.each`**: each row is `[name, terms, counts, expected]`. The assertion is `availabilityOf(terms, counts, NOW, PROMISE_DAYS)` compared with `toEqual`. The rows cover:
  - **Shelf stock**: stock on hand gives `in_stock` with `quantityAvailable`. No stock gives `out_of_stock` with quantity 0.
  - **Backorder**:
    - With no restock date, the result is `backorder` dated NOW + 30 days, with quantity equal to `backorderLimit`.
    - With a restock date, `availabilityDate` is that date.
    - A full cap (`backordered` equals `backorderLimit`) gives `out_of_stock`.
    - A restock date in the past gives `out_of_stock`.
    - With shelf units and a backorder cap, `in_stock` quantity is `available` plus the limit (2 + 5 = 7).
    - With an uncapped backorder (`backorderLimit: null`), the in_stock result has no quantity limit.
  - **Preorder** (`releaseDate` in the future):
    - With no cap, the result is `preorder` dated at the release date.
    - With allowance left, the quantity is the remaining allowance.
    - A full allowance gives `out_of_stock`.
    - With no allowance set, the result is `out_of_stock`.
    - A release date in the past behaves as a normal `in_stock` product.
  - **Unsellable products**: `active: false`, `purchasable: false` or a set `deletedAt` all give `out_of_stock` with quantity 0, even when stock exists.
- **Date-rollover test**: with `allowBackorder` and no restock date, the promised date is counted from a December `now` across a month and year end (2026-12-20T12:00Z becomes 2027-01-19T12:00Z).

## Relationships
Imports only `availabilityOf` from `src/modules/products/domain/availability.ts` and tests it directly. It uses no mocks or other collaborators.

## Notes
- Some expected objects omit `quantityAvailable` or `availabilityDate`. `toEqual` ignores properties that are `undefined`, so an expected object that leaves a key out also matches a result where that key is `undefined`.
- The backorder-without-restock-date row's quantity of 5 comes from `backorderLimit`, not from `available`.
