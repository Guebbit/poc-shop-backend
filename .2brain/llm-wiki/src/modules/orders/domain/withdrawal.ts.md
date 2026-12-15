---
source: src/modules/orders/domain/withdrawal.ts
source_sha256: afe746645b5bfd37c2fb24861d3858a02c1a5eb4d1cbd9e5cc001f9c50a13023
context_sha256: d757d9a0f65367639aaa44e6c3ed176345beec37e898cf3fca1c7e04bb38d669
generated_at: 2026-12-15T06:20:12.590259+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/withdrawal.ts

## Purpose
Pure domain logic for the consumer's right of withdrawal (Consumer Rights Directive Art. 9 and 11a). It computes when the withdrawal window closes, when the refund is due, and how long the legal guarantee lasts. It also decides whether an order may still be withdrawn, cancelled before dispatch, or have its address corrected. It depends only on the order's own data.

## Key elements
- **`isBeforeDispatch(order)`**: true when the status trait `beforeDispatch` holds and `fulfillment.shipped` is not true. A withdrawal then counts as a cancel rather than a return. It reads `shipped`, not `processing`, because a partly shipped order is still `processing`.
- **`canCorrectAddress(order)`**: true when the order has a `shippingAddress`, its status is before dispatch, and it is either not fully shipped or has `remaining > 0` units.
- **`withdrawUntilFrom(start, days)`**: the announced last day, as the end of the UTC day `days` after `start`. This is the date shown in mails, timeline rows and screens.
- **`withdrawalClosesAt(withdrawUntil)`**: the real close, one silent UTC day after the announced date.
- **`WITHDRAWAL_SEND_BACK_DAYS` / `WITHDRAWAL_REFUND_DAYS`**: both 14 (Directive Art. 14(1) and 13(1)).
- **`withdrawalRefundDueBy(informedAt, timeZone)`**: the last millisecond of the shop-zone day 14 days after the day the shop was informed.
- **`conformityUntilFrom(deliveredAt)`**: the end of the guarantee of conformity. It is two calendar years from delivery plus a 7-day margin, to the end of that UTC day.
- **`repairedConformityUntil(current)`**: extends the guarantee by 12 months after a repair.
- **`withdrawalStartFor(order, at)`**: the clock start. For digital-only orders it is `paidAt`, falling back to `at`. For goods it is the arrival time `at`.
- **`deliveryClockFor(order, at, days)`**: returns a `DeliveryClock` with `withdrawUntil` and `conformityUntil`.
- **`isExcludedFromWithdrawal(line)`**: true when `product.noWithdrawal === true` (Art. 16(c)–(d) goods).
- **`withdrawalRefusalOf(order, now)`**: returns the first `WithdrawBlockedReason`, or `undefined` if withdrawal is open. The reasons are `all_excluded`, `window_closed` and `nothing_left`. A canceled status has no reason. The function is cut off in the source I was given, so the full logic isn't described here.
- **Candidate interfaces**: `DispatchCandidate`, `AddressCandidate`, `WithdrawalClockCandidate`, `WithdrawableLine`, `WithdrawalCandidate`. Each lists only the fields its function reads.

## Relationships
- **`src/domain-primitives/time.ts`**: supplies `DAY_MS`, `dayInZone`, `endOfUtcDay` and `startOfDayInZone` for all date arithmetic.
- **`src/modules/orders/domain/status-traits.ts`**: `ORDER_STATUS_TRAITS` provides the `beforeDispatch` flag.
- **`src/modules/orders/domain/rules.ts`**: `isDigitalOnlyOrder` and the `ShippableLineCandidate` type, used to pick the clock start.
- **`src/modules/orders/domain/fulfillment.ts`**: the `FulfillmentSummary` type (`shipped`, `remaining`).
- **`@types`**: `OrderStatus` and `WithdrawBlockedReason`.
- The source says the withdraw button and the `POST /returns` door both use `withdrawalRefusalOf`, so they cannot disagree.
- Other neighbors in the graph are `src/modules/orders/domain/index.ts`, `src/modules/orders/emails.ts`, the order services (`actions.ts`, `address.ts`, `guarantee.ts`, `override.ts`), `src/modules/payments/services/refunds.ts`, and the unit and integration tests. They are consumers or exercisers of this module. The visible source does not show how each uses it.

## Notes
- Two dates exist on purpose. `withdrawUntil` is the announced date, and `withdrawalClosesAt` is one day later. The extra day means a buyer whose count is off by one is never turned away, and nobody is told a date later than the real close.
- Withdrawal windows use UTC days. Refund deadlines use the shop's IANA time zone.
- Weekend and holiday roll-over (Regulation 1182/71 Art. 3(4)) is not computed for withdrawal windows or refund deadlines. For the withdrawal window, the minimum configured period always outlasts it. For the refund deadline, rolling over would only move the date later, so an earlier date is lawful. The conformity guarantee instead absorbs it with a 7-day margin.
- An order with an empty `items` list returns `all_excluded` because `[].every(…)` is true. An order with no `items` field skips that check.
- `withdrawUntil` is absent until the clock starts (delivery, or contract conclusion for digital content). Before then the right exists but the window has no end.
- Made-to-order goods are still covered by the conformity guarantee. Art. 16 only removes the right of withdrawal.
- The source links to `docs/modules/orders.md#the-withdrawal-window` for the window rules.
