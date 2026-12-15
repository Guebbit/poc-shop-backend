---
source: src/modules/orders/events.ts
source_sha256: a82e4a46038492376315cd1f5ee9afc6102cf8666e7fa76db99980cf9b8a8b5c
context_sha256: 953b441fd4160adb31e46bfbf066169929c1506fdacbd452f506dd49e1473981
generated_at: 2026-12-14T13:20:47.203983+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/events.ts

## Purpose
Declares the domain event names that the `orders` module emits. The events themselves are defined in `./asyncapi.domain-events.yaml`. `orders` sits low in the dependency graph: payments and delivery depend on it, never the reverse. Announcing events is therefore the only way it can notify them. Exporting the names as constants lets emitters and listeners share one spelling instead of duplicating string literals.

## Key elements
Each export is a string constant typed with `satisfies DomainEventName` (imported from `@kernel/events`). `satisfies` keeps the literal type while checking the value against the kernel's event-name type.

- `ORDER_CREATED` = `'order.created'`
- `ORDER_STATUS_CHANGED` = `'order.status_changed'`
- `ORDER_STATUS_OVERRIDDEN` = `'order.status_overridden'`
- `ORDER_CANCELED` = `'order.canceled'`
- `ORDER_BILLING_CORRECTED` = `'order.billing_corrected'`
- `ORDER_REDACTED` = `'order.redacted'`
- `ORDER_PURCHASE_HOLD_PLACED` = `'order.purchase_hold_placed'`
- `PURCHASE_HOLD_REVIEW_FLAGGED` = `'purchase_hold.review_flagged'`
- `PURCHASE_HOLD_REVIEW_CLEARED` = `'purchase_hold.review_cleared'`

## Relationships
- **`src/kernel/events.ts`**: provides the `DomainEventName` type that every constant is checked against.
- The other neighbors are the module's services, repository, module wiring, index and integration tests (cancel, status, announce, purchase-hold, outbox, mail listeners, and others). They sit alongside this file in the graph. The file's content does not show which of them import which constants, so this page does not claim specific usages.

## Notes
- The file's comments refer to channels in `./asyncapi.domain-events.yaml`, which declares each event. Adding an event means declaring it there and adding a matching constant here. The kernel's `DomainEventName` type will reject names it doesn't recognize.
- The `purchase_hold.*` events use a different prefix from the `order.*` events, but they are declared in this same module.
