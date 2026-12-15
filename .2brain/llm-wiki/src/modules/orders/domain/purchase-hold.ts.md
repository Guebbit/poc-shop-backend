---
source: src/modules/orders/domain/purchase-hold.ts
source_sha256: 97a78321c4c7b274def8c0b5b7fa5d2634217f90d44d63a6d240972951de17a3
context_sha256: cbb948804b4c888026d04937cfbbf58f2b8fcb85deaef9b7deb0e18171fd56e5
generated_at: 2026-12-14T13:20:22.550310+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/purchase-hold.ts

## Purpose
Pure domain rules for purchase holds, which pause a buyer's checkout after repeated cancellations. The times, limit and window are all arguments, so the unit tests need no clock or database. The file also reads hold records, but only through a structural interface, so it names no stored model.

## Key elements
- `AUTOMATIC_PURCHASE_HOLD_MAX_DAYS` (7): the cap on how long an automatic hold can last. The comment gives GDPR Art. 22 as the reason: a machine's decision should stay temporary. It is a constant, not a setting. Manual holds have no maximum.
- `purchaseHoldUntil(cancelTimes, limit, windowDays, now)`: returns the instant a hold ends, or `undefined` if fewer than `limit` cancellations fall inside the window.
  - Only cancellations newer than `now - windowDays` are counted.
  - The end is the `(count - limit + 1)`-th oldest counted cancellation plus the window. That is the moment the count drops back under the limit.
  - The end is capped at `now + 7 days`. A shorter end is kept as it is.
- `PurchaseHoldFacts`: a structural view of the stored record, with optional `until`, `reason`, `note`, `setAt`, `resetAt` (the staff lift) and `flaggedAt` (the review flag).
- `ActivePurchaseHold`: the shape a checkout or banner needs, with `until`, `reason`, optional `note` and `setAt`.
- `activeHoldOf(facts, now)`: returns an `ActivePurchaseHold` only when `until`, `reason` and `setAt` are all present and `until` is in the future. Expired holds therefore need no sweep. `note` is included only if defined.
- `hasPurchaseHoldToClear(facts)`: true if `until` or `flaggedAt` is set. This includes holds that have ended but not yet been reaped. It backs the lift's 409 response.
- `countingSinceOf(facts)`: returns the later of `setAt` and `resetAt`, or `undefined` if neither is set. Cancellations at or before that mark are not counted again.

## Relationships
- Imports `DAY_MS` from `src/domain-primitives/time.ts` and the `PurchaseHoldReason` type from `src/types/index.ts`.
- `src/modules/orders/domain/index.ts` is the domain barrel for the orders module.
- `src/modules/orders/services/purchase-hold.ts` and `purchase-hold-records.ts` are the service-layer neighbors. They are the likely callers, since the stored row is meant to satisfy `PurchaseHoldFacts`.
- `src/modules/orders/presenter.ts` is a neighbor, and `ActivePurchaseHold` is the shape built for checkout or banner display.
- `src/modules/orders/tests/unit/purchase-hold.test.ts` is the unit suite that exercises these functions without a clock or database.

## Notes
- `cancelTimes` should already be narrowed to cancellations after `countingSinceOf(...)`. `purchaseHoldUntil` filters only by the window, not by the reset mark.
- `cancelTimes` can be in any order, because the function sorts them itself.
- The review flag (`flaggedAt`) outlives the pause until staff act. `hasPurchaseHoldToClear` therefore stays true after `until` has passed.
- The 7-day cap is also the default window, so a raised window cannot stretch an automatic hold past 7 days.
