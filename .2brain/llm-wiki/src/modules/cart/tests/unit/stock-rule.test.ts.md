---
source: src/modules/cart/tests/unit/stock-rule.test.ts
source_sha256: fab48dd0806685df88c7a102170b6667acf9da1054f0663e3dfd895f4f891045
context_sha256: a2959f0d899c7dc12abb7ca7691499f778c9e2c03fbf33c3e1cd757a147b3bb6
generated_at: 2026-12-14T12:27:51.729414+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/unit/stock-rule.test.ts

## Purpose
Unit tests for the cart's shared stock rules (`fitsStock`, `clampToStock`, `unitsShippingLater`). Checkout, cart writes and the cart view all rely on these rules. The tests use no mocks and no database.

## Key elements
- **`fitsStock` suite**: a table of quantity/available cases.
  - Exact fits pass: 5 of 5 fits, and 0 of 0 fits.
  - Over-asking fails, and any quantity against 0 available fails.
  - `null` or `undefined` availability fits nothing (the product is gone or hidden).
  - A parity check runs `evaluateCheckout` on a single line of quantity 5 against availability 0, 1, 4, 5 and 6. It asserts `verdict.ok` equals `fitsStock(5, available)`.
- **`clampToStock` suite**: `clampToStock(wanted, held, available)` returns `{ quantity }`, plus a `code` when it clamps.
  - Unknown availability (`undefined`) leaves the wanted quantity as is, with no code.
  - Wanting more than is buyable clamps to the buyable quantity with `MERCHANDISE_NOT_ENOUGH_STOCK`. For example, wanted 6 with 2 held and 4 available gives quantity 4.
  - With 0 available, wanting 2 gives quantity 0 with `MERCHANDISE_OUT_OF_STOCK`.
  - Lowering a line that is already above stock (held 8, available 3 or 0) is allowed and returns no code.
  - Raising such a line (wanted 9, held 8) keeps the held quantity of 8. It returns `MERCHANDISE_NOT_ENOUGH_STOCK` when 3 are available and `MERCHANDISE_OUT_OF_STOCK` when 0 are available.
- **`unitsShippingLater` suite**: takes `{ preorder, backorder, shelf, quantity }` and returns the number of units that ship later, or `undefined`.
  - A preorder defers all units, whatever the shelf holds.
  - A backorder defers only the shortfall: quantity 5 with shelf 2 gives 3, and with shelf 0 gives 5.
  - It returns `undefined` when the shelf covers the quantity, or when the line is neither preorder nor backorder.

## Relationships
- Imports `clampToStock`, `evaluateCheckout`, `fitsStock` and `unitsShippingLater` from `src/modules/cart/domain/index.ts`. That file is the domain entry point.
- The rule functions come from the domain layer. `stock.ts` and `rules.ts` are its neighbors and are not imported directly. The test does not say which file defines each function.
- `evaluateCheckout` is used only in the parity test, which ties checkout's stock verdict to `fitsStock`.

## Notes
- The `fitsStock` parity test guards against the two stock checks drifting apart.
- `clampToStock` never lowers a line when the request is to raise it. Only requests that lower the quantity are exempt from warnings.
