---
source: src/modules/returns/domain/reasons.ts
source_sha256: 3930ff4d7effcdd0004f3c366cb92f1564ddc6d31100fd71f70c5d417fd5493e
context_sha256: 76bb80814c022c2770999c3bfa6575fb0570d4b3bc5efb136f277422adb8f850
generated_at: 2026-12-14T14:00:16.883699+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/domain/reasons.ts

## Purpose
Pure domain logic that decides which return reasons a buyer can still give, based on the two deadlines an order froze at delivery (withdrawal and conformity). It encodes Consumer Rights Directive Art. 9/16 and the guarantee of conformity (Directive 2019/771 Art. 10). See `docs/modules/returns.md#the-two-deadlines`.

## Key elements
- `WITHDRAWAL_WINDOW_REASONS` — `withdrawal` and `other`. These follow the shop's withdrawal period (30 days by default) and the Art. 16 exclusion. `other` is a goodwill return, not a legal one.
- `CONFORMITY_REASONS` — `defective` and `wrong_item`. These are the legal guarantee of conformity, which lasts two years from delivery. It also covers made-to-order goods, because Art. 16 only removes the right of withdrawal.
- `FrozenDeadlines` — the input shape. `withdrawUntil?` and `conformityUntil?` are both optional `Date`s.
- `reasonsOpenAt(order, now)` — returns the reasons still open, in the order `withdrawal`, conformity reasons, `other`. The list is empty once both deadlines have passed.
- `isGuaranteeReason(reason)` — true if the reason is in `CONFORMITY_REASONS`.
- `isReasonOpen(order, reason, now)` — true if `reason` is in `reasonsOpenAt(order, now)`.
- `policyExceptionsOf(order, reason, requestedAt, takesExcludedGoods)` — returns the `ReturnPolicyException[]` that a staff-opened return waived, judged on the day the buyer asked:
  - `'window_closed'` if the reason was already closed at `requestedAt`.
  - `'excluded_goods'` if `takesExcludedGoods` is true and the reason is not a guarantee reason.

## Relationships
- Imports `ReturnReason` and the `ReturnPolicyException` type from `@types` (`src/types/index.ts`).
- Lives in the domain layer next to `index.ts` and `refund-due.ts`. The listed services (`create`, `deadlines`, `notify`, `options`, `proof`, `receive`) and the unit tests (`deadlines.test.ts`, `domain.test.ts`) are graph neighbors. The file itself imports only from `@types`.

## Notes
- The deadline check is inclusive (`now <= deadline`).
- An absent deadline counts as open. The clock has not started yet, because the order has not been delivered or the withdrawal clock has not begun.
- `reasonsOpenAt` does not use `WITHDRAWAL_WINDOW_REASONS`. It hardcodes `withdrawal` and `other` around the conformity reasons, so changes to that constant won't change the output.
- `policyExceptionsOf` records a waiver only for a staff-opened return. For a buyer-opened return nothing is waived, and the function doesn't check who opened the request, so the caller has to decide when to use it.
- `excluded_goods` is never recorded for `defective` or `wrong_item`.
