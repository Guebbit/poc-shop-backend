---
source: src/modules/orders/services/cancel.ts
generated_at: 2026-12-14T13:24:56.964595+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/cancel.ts

## Purpose
Cancels an order and makes the consequences stick. The status move, the release of the order's stock claim (a held reservation, or a paid order's committed hold), and the `order.canceled` outbox row all happen in one transaction. If the stock release throws, the status change rolls back too. The refund is not part of the transaction because it is money at a payment provider. Instead the event carries a `refund` flag, `payments` opens its refund record from that event, and the outbox relay retries until it has.

## Key elements
- **`CancelCause`** – type alias of `OrderCancelCause`. It is one value per reason and is never inferred from missing arguments.
- **`CANCEL_CAUSES`** – the table that defines each cause. Causes: `customer`, `operator`, `withdrawal`, `reservation_expired`, `erasure`, `payment_mismatch`, `lost`. Each row sets:
  - `by`: the lifecycle column and the timeline actor.
  - `mail`: `canceled`, `reservation-expiry` or `none`.
  - `analytics`: the analytics event name.
  - `refundIsChoice`: whether the caller decides on the refund.
  
  The table uses `satisfies Record<CancelCause, CauseRules>`, so a new cause in the contract fails to compile until it has a row.
- **`afterCancel(order, cause, refund, context?)`** – post-commit side effects. It records an audit row (`ORDER_CANCELED`, with cause, refund, paid flag and own-order flag) and emits an analytics event. It then returns `generateSuccess(order, 200)`. With no context it uses `systemCallerContext('Order')`, so system cancels are still audited.
- **`giveBackStock`** (internal) – calls `inventoryService.releaseForOrder`, and if that claims nothing, `releaseCommittedForOrder`. Each call claims its status conditionally, so calling the second speculatively is safe.
- **`moveToCanceled`** (internal) – runs the conditional `updateStatusIfIn` and appends a `canceled` timeline entry via `withTimeline`. If the update landed, it gives the stock back. It announces `ORDER_CANCELED` through the outbox, either joining a caller's transaction (`announceWithin`) or opening its own (`announceInTransaction`). After its own transaction commits, it calls `inventoryService.forgetAvailabilityForOrder`.
- **`attemptCancel`** (internal) – the cancel's write, in its own transaction or the caller's. It works out `refund` and builds the filter from the caller's scope and the cause's lifecycle column. It returns a `CancelAttempt` (`order`, `refund`, `scope`). The rest of this function is cut off in the source provided.

## Relationships
- **`@modules/inventory`** – `inventoryService` handles stock release (held and committed) and clearing availability entries.
- **`@kernel/outbox`** – `announceInTransaction` and `announceWithin` write the `order.canceled` row atomically with the status change.
- **`@kernel/permissions`** – `SYSTEM_ACTOR` and `systemCallerContext` supply the actor for system-initiated cancels.
- **`../domain`** – `OrderActor`, `buyerIdOf`, `ownOrderFlag` and `statusesLeadingTo` are used. Per the neighbor list, the domain also holds lifecycle, own-order and rules modules.
- **`../analytics` / `../audit`** – `ordersAnalyticsEvents` and `ordersAuditActions` supply the event and action names. They are emitted through `@infrastructure/observability/analytics` and `@infrastructure/observability/audit`.
- **`@infrastructure/http/response`** – `generateSuccess` and `generateReject` build the response objects.
- **`@infrastructure/i18n`** – `t` is imported for localized messages.
- **Sibling services** – `./read` (`getById`), `./timeline` (`withTimeline`), `./scope` (`cancelScope`, `actorOf`) and `../repository` (`orderRepository`).

## Notes
- The conditional filter combines the caller's scope with the cause's lifecycle column. Racing writes (an admin marking the order shipped, or a double-click) therefore resolve in storage, and exactly one write matches. `moveToCanceled` returns `null` when nothing matched.
- Only `operator` lets the caller decide on the refund (`refundIsChoice: true`). The default is `true`, and customers cannot waive it. `lost` never goes through `cancel()` and carries `refund: false`.
- The availability-entry deletion cannot roll back, so it runs only after the commit. When the caller supplies `within`, the caller must commit, nudge the relay and clear the availability entries (see `withdrawWithin`).
- A hold that has already expired counts as normal. The units are already back, so nothing more is released.
- `reservation_expired` maps to its own analytics event, so a timeout is never counted as a customer choice to cancel.
- The `mail` value names the buyer's explanation (sent by a separate cancel-mail module); `withdrawal` mail is left to `returns`, and `lost` is written by `markUndeliverable`.
