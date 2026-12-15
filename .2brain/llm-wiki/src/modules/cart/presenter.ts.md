---
source: src/modules/cart/presenter.ts
source_sha256: 83b8b0a93e5b7c9bcb5c5f9a4ec2f05cd4a4f03a64dc3e61e41a193470f59f34
context_sha256: 0c44bd3d3962f548694b365ee02ba65555a09dcbffe244e5153d7e48a5ffc486
generated_at: 2026-12-14T12:19:41.130335+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/presenter.ts

## Purpose
Turns a cart's already-computed facts into the `CartResponse` that the API contract (`openapi.yaml`) declares. It is the single place that decides what goes on the wire, including client-facing flags (`canIncrease`, `checkoutable`) so clients don't have to derive them.

## Key elements
- `CartView`: type alias for `CartResponse`. The cart is built here, not serialized.
- `JudgedCartLine`: a stored line (`productId`, `quantity`) plus the product's stock answer (`availability`, optional `availabilityDate`, `quantityAvailable`, `quantityBackordered`) and a `buyable` flag. `buyable` means the product is shown, on sale, and the line holds no more than can be bought.
- `CartFacts`: the presenter's input. It holds the judged `lines`, `count`, `quantity`, `itemsTotal`, `shippingCost`, `totalPrice`, `currency`, `shipping`, the per-line ceiling `lineMax`, and optional `warnings`. All numbers are computed upstream.
- `presentCart(facts)`: builds the response.
  - **`items`:** each line is mapped to a wire item. The optional fields `availabilityDate`, `quantityAvailable` and `quantityBackordered` are included only when defined.
  - **`canIncrease`:** true when `quantity < lineMax` and (`quantityAvailable` is undefined or `quantity < quantityAvailable`).
  - **`summary`:** `itemsCount`, `totalQuantity`, `itemsTotal`, `shippingCost`, `totalPrice` and `currency`.
  - **`shipping`:** passed through unchanged.
  - **`checkoutable`:** true only if there is at least one line and every line is `buyable`.
  - **`warnings`:** copied into the response only when non-empty.

## Relationships
- Imports `Availability`, `CartResponse`, `CartShipping` and `CartWarning` from `@types` (`src/types/index.ts`).
- Its module doc says `src/modules/cart/services/view.ts` reads the lines, ledger and shipping options that feed this presenter.
- The other graph neighbors (`src/modules/cart/index.ts`, `src/modules/cart/services/items.ts`, `src/modules/cart/services/merge.ts`, and `src/modules/delivery/tests/unit/fulfillment.test.ts`) are related through the dependency graph. The file's content shows no direct interaction with them.

## Notes
- The presenter is pure and does no computation beyond the per-line `canIncrease` and the overall `checkoutable`. Totals are strings of decimal text supplied by the caller.
- `warnings` is typed `| undefined` explicitly and is omitted from the output when empty, so a read or a write that landed as asked has no `warnings` key.
