---
source: src/modules/orders/domain/withdrawal.ts
source_sha256: afe746645b5bfd37c2fb24861d3858a02c1a5eb4d1cbd9e5cc001f9c50a13023
context_sha256: 09f90dd5f613116b5458b054927b9aa8a8c1371340800c17aa0ec3a374b354e8
generated_at: 2026-12-19T11:41:54.065025+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/withdrawal.ts

## Purpose
Pure domain logic for the consumer right of withdrawal (Consumer Rights Directive Art. 9 and 11a). It answers what an order alone can say: when the withdrawal window closes, when the refund is due, how long the legal guarantee lasts, and whether withdrawal is open. For goods the clock starts at delivery. For digital-only orders it starts at the conclusion of the contract, which here is payment. Before the clock starts, `withdrawUntil` is absent.

## Key elements
- **`isBeforeDispatch(order)`** – true when the status trait `beforeDispatch` holds and `fulfillment.shipped !== true`. It decides whether a withdrawal is a cancel or a return. It reads `shipped` rather than `processing`, so a partly shipped order is not refunded whole.
- **`canCorrectAddress(order)`** – true when the order has a `shippingAddress`, its status is `beforeDispatch`, and it is either not yet shipped or still has `remaining > 0` units.
- **`withdrawUntilFrom(start, days)`** – the announced last day: the end of the UTC day `days` days after `start`. The start day is not counted, and weekend and holiday roll-over is not computed.
- **`withdrawalClosesAt(withdrawUntil)`** – the real close: the announced deadline plus one silent UTC day (`DAY_MS`).
- **`WITHDRAWAL_SEND_BACK_DAYS`, `WITHDRAWAL_REFUND_DAYS`** – both are 14 (Directive Art. 14(1) and 13(1)).
- **`withdrawalRefundDueBy(informedAt, timeZone)`** – the last millisecond of the shop-zone day that is 14 days after the day the shop was told.
- **`conformityUntilFrom(deliveredAt)`** – the end of the guarantee: two calendar years from delivery plus a 7-day margin, to the end of that UTC day.
- **`repairedConformityUntil(current)`** – the guarantee end moved 12 months later, keeping the time of day.
- **`withdrawalStartFor(order, at)`** – the clock start: `paidAt ?? at` for digital-only orders (via `isDigitalOnlyOrder`), otherwise `at`.
- **`deliveryClockFor(order, at, days)`** – returns a `DeliveryClock` with `withdrawUntil` and `conformityUntil`, both frozen when an order is delivered.
- **`isExcludedFromWithdrawal(line)`** – true when `line.product.noWithdrawal === true`, which covers the Art. 16(c)–(d) excluded goods.
- **`withdrawalRefusalOf(order, now)`** – returns the first `WithdrawBlockedReason`, or `undefined` when withdrawal is open. The reasons are `all_excluded`, `window_closed` and `nothing_left`. The visible part of the file ends partway through this function, so its remaining logic is not documented here.
- **Candidate interfaces** – `DispatchCandidate`, `AddressCandidate`, `WithdrawalClockCandidate`, `WithdrawableLine` and `WithdrawalCandidate`. Each is a minimal structural shape, so callers can pass any order-like object.

## Relationships
- **`src/domain-primitives/time.ts`** supplies `DAY_MS`, `dayInZone`, `endOfUtcDay` and `startOfDayInZone`, which all the date arithmetic uses.
- **`status-traits.ts`** supplies `ORDER_STATUS_TRAITS`, whose `beforeDispatch` flag is used by `isBeforeDispatch`, `canCorrectAddress` and the refusal logic.
- **`rules.ts`** supplies `isDigitalOnlyOrder` and the `ShippableLineCandidate` type for the clock start.
- **`fulfillment.ts`** supplies the `FulfillmentSummary` type, from which `shipped` and `remaining` are picked.
- `withdrawalRefusalOf` is documented as the single answer read by both the withdraw button and the `POST /returns` door, so they cannot disagree.
- The graph also links this file to `src/modules/orders/domain/index.ts`, the order services (`actions`, `address`, `guarantee`, `override`, `status`), `repository.ts`, `emails.ts` and several integration tests. The visible content does not show how each uses it.

## Notes
- There are two deadlines. `withdrawUntil` is the announced date shown in mails, timelines and screens. `withdrawalClosesAt` adds one silent day so that buyers who count slightly differently are never turned away.
- Days are UTC days for the withdrawal and guarantee periods. The refund deadline uses the shop's IANA zone.
- Legal constants are plain numbers in this file (14 days, 2 years plus a 7-day margin, 12-month repair extension). When the law changes, edit them here.
- An order with an empty `items` array gets `all_excluded`, because `[].every(…)` is true. An order with no `items` field skips that check.
- The file's comments point to `docs/modules/orders.md#the-withdrawal-window` for the window rules.
