---
source: src/modules/products/domain/backorder.ts
source_sha256: c4090babdd1e38254a5d0d1759c509b0cb51cbcf18e7468039c9c0f9746f35cf
context_sha256: 0525bd2bb31ba1762e2235f9cadd42b01a92824c929e5423b547c1c8cc7789c8
generated_at: 2026-12-14T13:50:33.750408+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/domain/backorder.ts

## Purpose
Pure domain rule that decides whether a *released* product can keep being sold on backorder while its shelf is empty. The clock is passed in as `now`, so every case can be tested without waiting. The result is derived on demand and never stored.

## Key elements
- **`BackorderFacts`** (interface): extends `PreorderFacts` with two optional fields.
  - `allowBackorder?: boolean`: the switch. Absent reads `false`.
  - `restockDate?: Date`: when stock is expected back. Once it has passed, the product reads as sold out until staff set a new date or clear it.
- **`isBackorder(facts, now): boolean`**: returns `true` only when all of these hold:
  - `allowBackorder === true`
  - `active !== false`
  - `purchasable !== false`
  - `!isPreorder(facts, now)`, meaning the product is already released
  - `restockDate` is undefined, or strictly later than `now`

## Relationships
- **`./preorder`**: imports `isPreorder` and `PreorderFacts`. Backorder applies only after the preorder phase ends, and `BackorderFacts` inherits the preorder facts (including `active` and `purchasable`).
- **`./availability`**, **`src/modules/cart/services/preorder.ts`** and **`src/modules/cart/services/view.ts`**: neighbors in the dependency graph. The file's doc comments say the availability rule adds the inventory allowance on top of this result. Nothing in this file shows how the cart services use it.
- **`./index`**: sits beside it in the domain folder (presumably the barrel export; the file itself doesn't show this).
- **`src/modules/products/tests/unit/backorder.test.ts`**: unit tests for this rule.

## Notes
- This covers only the product's *terms*. It does not check the backorder allowance. That belongs to `inventory` and is enforced by `availableFor`.
- A restock date equal to `now` counts as passed, because the comparison is strict `>`.
- A passed restock date is deliberately treated as sold out. The comment's reasoning is that a missed date means the shop has no basis to promise another.
- `active` and `purchasable` default to permissive. Only an explicit `false` blocks backorder.
- Further docs: `docs/modules/products.md#backorder`.
