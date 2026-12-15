---
source: src/modules/orders/events.ts
source_sha256: a82e4a46038492376315cd1f5ee9afc6102cf8666e7fa76db99980cf9b8a8b5c
context_sha256: 39eca8ad9a5a6b97848826b0464f5469ad6617edb5390838111e145d177c246b
generated_at: 2026-12-15T06:20:23.509085+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/events.ts

## Purpose
Central list of the domain event names the `orders` module emits. Each name is declared in `./asyncapi.domain-events.yaml`. `orders` sits low in the dependency graph (payments and delivery depend on it, not the reverse), so announcing events is its only way to notify them. The constants are exported so emitters and listeners use one spelling instead of duplicated string literals.

## Key elements
All exports are string constants checked with `satisfies DomainEventName`:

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
- **`src/kernel/events.ts`**: supplies the `DomainEventName` type. Every constant must satisfy it.
- **`src/modules/orders/index.ts`, `src/modules/orders/module.ts`**: part of the same module. The file doesn't show how they use these constants.
- **`src/modules/orders/services/announce.ts`, `src/modules/orders/services/cancel.ts`, `src/modules/orders/services/purchase-hold.ts`, `src/modules/orders/services/purchase-hold-records.ts`**: sibling services in the module's graph neighborhood. The file doesn't show which constants each one uses.
- **Tests** (`src/modules/orders/tests/integration/*`, `src/modules/orders/tests/unit/public-events.test.ts`): sit alongside the module and are linked to this file in the dependency graph. The file itself doesn't show what they assert.

## Notes
- The file contains only constants and no logic. To add an event, declare it in `asyncapi.domain-events.yaml` and add a matching constant here.
- `satisfies DomainEventName` keeps each literal type narrow. It also fails type-checking if the name isn't registered in the kernel's event type.
- Only `ORDER_CANCELED` has a doc comment about sharing one spelling between emitter and listeners. The other constants just point to their AsyncAPI channel.
