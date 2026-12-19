---
source: src/modules/orders/services/cancel.ts
source_sha256: 2fd8b40b305bf957471fabf4dd37ae088e291db07bb9ae5309464146e16cb2e1
context_sha256: 4ec293555c4b9363a6d991f106369cdfcad1493846a4c80abd53a04159573152
generated_at: 2026-12-19T11:44:53.299966+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/cancel.ts

## Purpose
Implements order cancellation and its consequences as one transactional unit. The status move, the stock release (including a paid order's committed hold) and the `order.canceled` outbox row commit or roll back together. The refund is not part of the transaction (it is money at a provider and can't roll back). Only the promise to refund is recorded, as `refund` on the outbox event. `payments` opens its refund record from that event, and the outbox relay retries until it does.

## Key elements
- **`CancelCause`**: type alias of `OrderCancelCause`. It gives one explicit value per cancel reason and is never inferred from missing arguments.
- **`CANCEL_CAUSES`** (exported): the table of rules per cause (`customer`, `operator`, `withdrawal`, `reservation_expired`, `erasure`, `payment_mismatch`, `lost`). Its `satisfies Record<CancelCause, CauseRules>` forces a new row when the contract adds a cause. Each row sets:
  - `by`: the lifecycle column and the timeline actor.
  - `mail`: `canceled`, `reservation-expiry` or `none`.
  - `analytics`: the analytics event name.
  - `refundIsChoice`: whether the caller decides on the refund. Only `operator` sets it to `true`.
- **`giveBackStock`** (internal): tries `inventoryService.releaseForOrder` (a `held` reservation). If that claims nothing, it calls `releaseCommittedForOrder` (a paid order's committed hold, where nothing is restocked).
- **`moveToCanceled`** (internal): runs the conditional `orderRepository.updateStatusIfIn` inside `withTimeline`, which adds a `canceled` timeline entry. If the move landed, it gives the stock back. It then announces `ORDER_CANCELED` through the outbox, with `orderId`, `refund`, `cause` and an optional `informedAt`.
  - With a caller-owned `within` session it uses `announceWithin`, and the caller commits.
  - Otherwise it uses `announceInTransaction`, then calls `inventoryService.forgetAvailabilityForOrder` after the commit.
- **`afterCancel`** (exported): post-commit side effects. It calls `recordAudit` and `emitAnalyticsEvent` and returns `generateSuccess(order, 200)`. Without a caller context it uses `systemCallerContext('Order')`, so system cancels are still audited. The audit metadata holds `cause`, `refund`, `paid` and `ownOrderFlag(...)`.
- **`CancelAttempt`** / **`attemptCancel`** (internal): the cancel's write. It derives `refund` as `refundChoice ?? true` for operator-choice causes and `true` otherwise. The filter carries the caller's scope and the cause's lifecycle column, so races (a racing admin "shipped", a double-click) resolve at the storage layer. The visible part of the file ends partway through this function.

## Relationships
- **`@kernel/outbox`**: provides `announceInTransaction` and `announceWithin` for announcing the cancel through the outbox. `../events` provides `ORDER_CANCELED`.
- **`@kernel/permissions`**: provides `SYSTEM_ACTOR` and `systemCallerContext` for system-initiated cancels.
- **`@modules/inventory`**: `inventoryService` handles the stock release and the availability cleanup.
- **`../domain`** (`lifecycle.ts`, `own-order.ts`, `rules.ts` via the index): provides `buyerIdOf`, `ownOrderFlag`, `statusesLeadingTo` and the `OrderActor` type.
- **`../analytics`** and **`../audit`**: provide `ordersAnalyticsEvents` and `ordersAuditActions`. They are emitted through `@infrastructure/observability/analytics` and `@infrastructure/observability/audit`.
- **`@infrastructure/http/response`**: provides `generateReject` and `generateSuccess`.
- **`@infrastructure/i18n`**: `t` is imported, so user-facing messages are presumably localized. The visible part of the file doesn't show it being used.
- **Sibling services**: `./read` (`getById`), `./timeline` (`withTimeline`) and `./scope` (`cancelScope`, `actorOf`). It also uses `../repository` (`orderRepository`).

## Notes
- If stock release throws, the status change rolls back too. Units are never lost from sale behind an order that reads `canceled`.
- The availability entry is deleted only after the commit, because that delete can't roll back. When a `within` session is passed, the caller must commit, nudge the relay and clear the availability entries (see `withdrawWithin`).
- Customers are always refunded, because that is the promise `paid` is cancelable on. Only operators can waive the refund.
- `lost` is written by `markUndeliverable`, not by `cancel()`. The returns remainder cancel already refunded, so it carries `refund: false`.
- The `mail` rule of each cause is documented as being sent by `./cancel-mail.ts`. Withdrawal causes send no mail from here, because `returns` sends its own acknowledgement. Erasure and the other system causes (`payment_mismatch`, `lost`) have `mail: 'none'`, as does `withdrawal`.
- A `reservation_expired` cancel is counted under `ORDER_RESERVATION_EXPIRED` analytics, never as a customer's choice to cancel.
- Related docs: `docs/understand/outbox.md#using-it`.
