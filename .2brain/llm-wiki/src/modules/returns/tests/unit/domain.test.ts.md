---
source: src/modules/returns/tests/unit/domain.test.ts
source_sha256: c63f01e0a30f540f852316edb4059940fdb99bca66997693429e79a5434737f8
context_sha256: 1c786b9ab7ba1816ff3f20e1959c3a39dc307bba33890f64b10331e54deb8abd
generated_at: 2026-12-14T14:08:12.874431+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/unit/domain.test.ts

## Purpose
Unit tests for the pure rules in the returns domain: which status a new return starts in, which lines a return may contain, how much of an order is still returnable, and how existing returns and cancellations are accounted for. No database is involved, so every boundary can be exercised directly.

## Key elements
Each `describe` block targets one domain function (or a small group):

- **`initialStatusFor`**: a `withdrawal` opens as `approved`; `defective`, `wrong_item` and `other` open as `requested`.
- **`wireLines`**: converts ids to strings and keeps the quantity.
- **`returnableLinesOf`**: drops lines matching an exclusion predicate (e.g. digital goods) and keys the rest by string id.
- **`quantitiesByProduct`**: sums quantities per product across lines, preserving first-seen order.
- **`returnableQuantities`**: ordered quantity minus what earlier returns took. Duplicate lines are summed, and the result never goes below zero.
- **`checkRequestedLines`**: returns `{ ok: true, lines }` or `{ ok: false, reason }`.
  - With no list or an empty list, it takes everything remaining and skips used-up products.
  - Reasons are `nothing-returnable`, `too-many` and `unknown-product`.
  - Quantities for a product named twice are summed before the comparison.
- **`holdsReturnedGoods`**: true for returns in `QUANTITY_HOLDING_RETURN_STATUSES`. False for `declined`, for cancellations, and for closed `replace`/`repair` remedies. A closed `refund` still holds.
- **`takesLastUnit`**: true only when every ordered unit of every product is accounted for. It is measured against the ordered quantity, so extra or unknown products don't help.
- **`accountsOf`**: takes records and a currency (`'EUR'`) and returns `accountedFor` lines and `shippingRefunded`.
  - It counts cancellations and returns whose goods are back, such as `closed` and `received`.
  - It excludes `approved`, `declined` and `canceled` returns.
  - It excludes `replace`/`repair` returns from both units and shipping.
  - Shipping is summed in minor units (`0.10 + 0.20` gives `0.30`; `4.00 + 1.50` gives `5.50`), and only from settled records.
  - A return whose refund opened on `proofOfSendingAt` is counted even though its goods aren't back. The visible part of the file starts this case but stops partway.
- **Local helper `id(value)`**: builds an object that stringifies to the given product id, standing in for a real id type.

The file also imports `BACK_RETURN_STATUSES`, `policyExceptionsOf`, `checkStatement`, `reasonsOpenAt` and `resolveRestock`. They are not exercised in the part of the file shown here.

## Relationships
- Imports everything from `src/modules/returns/domain/index.ts`, the barrel for the domain module, rather than from individual files.
- The imported symbols come from the barrel's sibling files:
  - `lifecycle.ts`: statuses and `initialStatusFor`.
  - `quantities.ts`: line and quantity rules.
  - `accounting.ts`: `accountsOf` and related accounting.
  - `reasons.ts`: `reasonsOpenAt`.
  - `restock.ts`: `resolveRestock`.
  - `statement.ts`: `checkStatement`.
  
  Which file exports which symbol is inferred from the neighbor names, not shown in this file.

## Notes
- Test inputs use `{ toString }` stand-ins for ids, so the rules must depend only on stringification.
- Several test names state the business rule behind them: a withdrawal is a right and needs no approval, a cancellation's units never shipped so they can't come back, and a replaced or repaired item is back with the buyer so it stays returnable.
