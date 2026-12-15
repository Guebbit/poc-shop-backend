---
source: src/modules/orders/services/cancel.ts
generated_at: 2026-12-15T06:21:45.106850+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/cancel.ts

## Purpose
Cancels an order and makes the consequences stick. The status move, the release of the order's stock claim (a `held` reservation or a paid order's `committed` hold) and the `order.canceled` outbox row all happen in one transaction. If the release throws, the status change rolls back too. The refund is not part of the transaction because it is money at a provider. The cancel only records the promise to refund, as a `refund` flag on the event. `payments` opens its refund record from that event, and the outbox relay retries the event until it does.

## Key elements
- **`CancelCause`** is a type alias of `OrderCancelCause`. It is the contract's `cause` for `order.canceled`.
- **`CANCEL_CAUSES`** is the table that defines what each cause decides. It is typed `as const satisfies Record<CancelCause, CauseRules>`. The causes are `customer`, `operator`, `withdrawal`, `reservation_expired`, `erasure`, `payment_mismatch` and `lost`. Each row sets:
  - `by`: the lifecycle column and the actor shown on the timeline.
  - `mail`: `canceled`, `reservation-expiry` or `none`.
  - `analytics`: the analytics event name.
  - `refundIsChoice`: true only for `operator`.
- **`afterCancel(order, cause, refund, context?)`** runs after the commit. It records an audit row (`ORDER_CANCELED`) and emits an analytics event. It then returns `generateSuccess(order, 200)`. When `context` is absent it uses `systemCallerContext('Order')`, so system cancels are still audited. The audit metadata holds `cause`, `refund`, `paid` and `ownOrderFlag`.
- **`giveBackStock`** (internal) calls `inventoryService.releaseForOrder`. If that claims nothing, it calls `releaseCommittedForOrder`. Each claims conditionally, so calling the second speculatively is safe. A paid order's units never left the shelf, so nothing is restocked.
- **`moveToCanceled`** (internal) is the atomic step.
  - It calls `orderRepository.updateStatusIfIn` inside `withTimeline`, adding a `canceled` timeline entry.
  - If the update matched, it calls `giveBackStock`.
  - It announces `ORDER_CANCELED` with `orderId`, `refund`, `cause` and an optional `informedAt`.
  - With a `within` session it uses `announceWithin`, and the caller commits. Otherwise it uses `announceInTransaction` and then calls `inventoryService.forgetAvailabilityForOrder`, because that delete cannot roll back.
- **`attemptCancel`** (internal) does the cancel's write, in its own transaction or the caller's.
  - The filter carries the caller's scope and the cause's lifecycle column, so a race with an admin "shipped" or a double-click resolves in storage with exactly one write matching.
  - `refund` defaults to `true` unless the cause's `refundIsChoice` is set and the caller supplied a choice.
  - It returns a `CancelAttempt` of `{ order, refund, scope }`.
  - Its body is cut off in the provided source.

## Relationships
- **`@kernel/outbox`**: `announceInTransaction` and `announceWithin` write the `order.canceled` row in the same transaction.
- **`@modules/inventory`**: `inventoryService` provides the stock release and `forgetAvailabilityForOrder`.
- **`@kernel/permissions`**: `SYSTEM_ACTOR` and `systemCallerContext` stand in for system-initiated cancels.
- **`../domain`**: supplies `buyerIdOf`, `ownOrderFlag`, `statusesLeadingTo` and the `OrderActor` type.
- **`../analytics` and `../audit`**: supply the analytics event names and the audit action (`ordersAnalyticsEvents`, `ordersAuditActions`). They are emitted through `@infrastructure/observability/analytics` and `@infrastructure/observability/audit`.
- **`@infrastructure/http/response`**: `generateSuccess` and `generateReject` build the responses.
- **`@infrastructure/i18n`**: `t` is imported, probably for localized rejection messages. The visible part of the file does not use it.

## Notes
- The cause is always explicit. It is never inferred from which argument is missing.
- A new cause in the contract's `asyncapi.domain-events.yaml` fails the `satisfies` check on `CANCEL_CAUSES` until a row is added.
- `lost` is written by `markUndeliverable`, not by `cancel()`. It carries `refund: false`, and `refundIsChoice` does not apply to it.
- A customer cancel is always refunded. A paid order is cancelable on that promise, and the customer cannot waive it. Only an operator can cancel without a refund.
- An already-expired hold is an ordinary case, because the units are already back.
- The `mail` value is consumed by `./cancel-mail.ts`, which sends the buyer's explanation.
- See `docs/understand/outbox.md#using-it`.
