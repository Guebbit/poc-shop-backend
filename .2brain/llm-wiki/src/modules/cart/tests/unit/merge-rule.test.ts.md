---
source: src/modules/cart/tests/unit/merge-rule.test.ts
source_sha256: 35d94e99d43c440a8e0217f8d353264c69a7f55b96c107554551f090897ae2ac
context_sha256: 6f52cc7dfda46b2f1b87a2ef78e58241f8d80359c59d06b948d33202fa38b7c2
generated_at: 2026-12-14T12:27:37.182738+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/unit/merge-rule.test.ts

## Purpose
Unit tests for `planMergeLine`, the cart domain's merge rule. It decides how much of a guest cart line to add to a cart and why a line may land short. The tests use no mocks and no database. They combine named cases that pin which reason wins with grid-based invariant checks.

## Key elements
- `LINE_MAX` (999) and `MAX_LINES` (100): the per-line ceiling and the cart line limit used in these cases.
- `plan(facts)`: a helper that calls `planMergeLine`. It defaults `listed: true`, `lines: 0` and `quantityAvailable: undefined`, and always sets `lineMax` and `maxLines`. Each case names only `requested` and `held`, plus whatever else it is about.
- `describe('planMergeLine')` named cases:
  - Plain add: `{ add }` with no reason when nothing is held.
  - `summed`: the cart already held some of the product.
  - `capped`: the sum would pass the ceiling, the line is already at the ceiling, or a single request exceeds it. Landing exactly on the ceiling gives no reason.
  - `removed`: the product is not listed.
  - `cart_full`: a new product when the cart is at `MAX_LINES`. A line the cart already holds still grows.
- `stock` block:
  - Stock is judged against held plus requested. The verdict is `stock: { code, wanted }`, using `MERCHANDISE_NOT_ENOUGH_STOCK` or `MERCHANDISE_OUT_OF_STOCK`.
  - A line already above the stock number is never lowered (`add: 0`).
  - Stock clamps after the ceiling, and the `capped` reason is kept.
  - An unlisted product reports no stock verdict.
- Precedence block: when several reasons apply, the first of `removed`, `cart_full`, `capped`, `summed` wins. The block pins `removed > cart_full > capped > summed` pairwise, including `removed` over `capped` and `removed` over `summed`.
- Grid block: `it.each` over requested × held × listed (5 × 5 × 2 combinations).
  - Invariant 1: `add` is at least 0, at most `requested`, and the resulting quantity is at most `LINE_MAX`. An unlisted product adds nothing.
  - Invariant 2: a `reason` is present exactly when the line did not land as asked. The test treats "landed as asked" as listed, `add === requested` and `held === 0`.

## Relationships
- `src/modules/cart/domain/index.ts`: the import path (`../../domain`) for `planMergeLine` and the `MergeLineFacts` type.
- `src/modules/cart/domain/merge.ts`: the module header names the rule as living in the cart's domain layer. This file does not import `merge.ts` directly, so the link is through `index.ts`.
- `scenarios/products.ts` and `src/modules/locales/services/translations.ts` are graph neighbors, but this file does not import them.

## Notes
- The stock result names a code for the caller to warn with. The test file does not translate it.
- A held line above the stock number gets no `reason`. The stock verdict carries the explanation.
- The `LINE_MAX` comment says it is the ceiling "as the model declares it". The test hardcodes 999 and does not import it.
