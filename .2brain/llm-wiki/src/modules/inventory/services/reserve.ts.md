---
source: src/modules/inventory/services/reserve.ts
source_sha256: d8fb31d34fc6b2d23311a0805b67f8f9e5c57d2ac50827535198cfc542ace8f1
context_sha256: bfeb7746c18dddd468ca2f42b9470c034a711a2c6ab508965bd7683cb75f9d84
generated_at: 2026-12-14T12:41:17.211461+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/services/reserve.ts

## Purpose
Takes a stock hold for an order using an all-or-nothing rule: every line is held, or none is and anything already taken is given back. It makes checkout retries safe and keeps the hold record consistent with the stock counters, even if the process dies partway through.

## Key elements
- **`reserveForOrder(orderId, lines, holdMinutes = reservationTtlMinutes())`** is the only export visible here. It does the following:
  - It first inserts an empty hold. The unique `orderId` means a retry loses the insert, and the function then returns `held: true` with the existing hold's expiry and `owed: []`.
  - It takes the lines one by one in lock order and collects the owed (backorder) parts.
  - On a refused line it reads the blocker's level and product to build a `StockShortfall`, then unwinds. The rest of that branch is beyond what I can see.
  - It returns a `ReserveOutcome`: `held`, or the shortfalls with the actual availability.
  - A line that throws unwinds the same way and then rethrows.
- **`giveBack(orderId, takenProductIds)`** calls `releaseForOrder`. If the release fails, it logs the error and calls `forgetAvailability` for the taken products. It never throws, so the caller still reports the original refusal.
- **`inLockOrder(lines)`** returns a copy of the lines sorted by product id. The consistent order stops two multi-line checkouts from refusing each other.
- **`takeLine(orderId, line)`** takes one line in one transaction, which also pushes the line onto the hold. Lines with `spill` that aren't backorders go to `takeSpillLine`.
- **`takeSpillLine(orderId, line)`** takes the whole line from the shelf if it fits. Otherwise it takes the shelf part and claims the rest against the preorder cap as a `backorder` part. If the cap refuses, it throws `OwedRefused`, the transaction rolls back, and the function returns `null`.
- **`pushed(orderId, parts, session)`** adds the parts to the hold in the same transaction. It throws `HoldClaimed` if the hold is no longer `held`.
- **`takeReasonFor(line)`** maps a backorder line to `StockMovementReason.backorder` and any other line to `reserve`.
- **`leftFor(line, level)`** computes the units still available after a refusal:
  - For a backorder line, it returns the room left on the allowance (`roomOn`).
  - For a spill line, it returns shelf units plus room.
  - For any other line, it returns shelf units only.
- **`owedPartsOf(line, parts)`** returns the backorder parts of a line that was asked for as shelf units. A line asked for as a backorder yields none.
- **`OwedRefused` / `HoldClaimed`** are internal error classes that abort a line's transaction.

## Relationships
- **`./transition` (`applyTransition`)** moves the stock counters for every take, always inside the caller's transaction session.
- **`../repository`** supplies `reservationRepository` (`insertHold`, `pushItems`, `findByOrderId`) and `stockLevelRepository` (`findByProductId`).
- **`./holds` (`releaseForOrder`)** unwinds a failed reserve. The hold is never deleted. It ends `released`, or stays `held` for the sweep if the release fails.
- **`./availability` (`forgetAvailability`)** clears cached availability entries after the lines are taken and when a release fails.
- **`@infrastructure/runtime/database` (`withTransaction`)** wraps each line's take.
- **`@infrastructure/adapters/logger`** logs failed rollbacks.
- **`../config` (`reservationTtlMinutes`)** supplies the default hold TTL.
- **`../domain` (`roomOn`)** computes the remaining preorder allowance.
- **`@modules/products`** is imported, and its `productService` is used to look up the blocking product when a line is refused.
- **`./types` and `../model`** supply `StockLine`, `StockShortfall`, `ReserveOutcome` and `StockLevelDocument`.
- **`@domain-primitives/time` (`MINUTE_MS`)** converts the hold minutes to an expiry.
- **`./index`** is the services barrel, and `src/modules/delivery/tests/unit/fulfillment.test.ts` appears in the dependency graph. I can't see how either one uses this file.

## Notes
- Each line gets its own transaction, not the whole order. Cross-line atomicity comes from the hold record plus `giveBack`, not from one big transaction.
- The hold is written empty first and each line is added in the same transaction as its counter move. So the hold never lists a line whose counters didn't move, and the sweep can't release a unit the order never held.
- The ledger shows the take and the give-back as separate entries instead of netting them to nothing.
- Availability cache entries can't roll back with a transaction. They are cleared once after all lines are taken, and a refusal or throw is refreshed by the release that unwinds it.
- A hold the sweep has already claimed releases nothing in `giveBack`, so units are not given back twice.
- `holdMinutes` can be overridden for payment methods with longer windows, such as `bank_transfer`.
- The ESLint `no-restricted-syntax` rule is deliberately disabled around the `try` block in `reserveForOrder`, because partial rollback needs a manual try/catch.
