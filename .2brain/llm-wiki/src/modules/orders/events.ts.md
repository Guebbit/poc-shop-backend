---
source: src/modules/orders/events.ts
source_sha256: f611f17492cbbecab563e3994833affa922e160eab2fcb769f8ffd32b242a62c
context_sha256: 8c41e3a539bf66cb1935c06f56be70a205cffe19e8d8a9803c42b61e79690f3e
generated_at: 2026-12-19T11:41:59.830197+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/events.ts

## Purpose
Central declaration of the domain event names the `orders` module emits. Each event is declared in `./asyncapi.domain-events.yaml`. Because `orders` sits low in the dependency graph (payments and delivery depend on it, never the reverse), announcing events is the only way it can notify them. The file exports constants so emitters and listeners share one spelling instead of duplicated string literals.

## Key elements
All exports are string constants typed with `satisfies DomainEventName`, imported from `@kernel/events`:

- `ORDER_CREATED` (`'order.created'`)
- `ORDER_STATUS_CHANGED` (`'order.status_changed'`)
- `ORDER_STATUS_OVERRIDDEN` (`'order.status_overridden'`)
- `ORDER_CANCELED` (`'order.canceled'`)
- `ORDER_BILLING_CORRECTED` (`'order.billing_corrected'`)
- `ORDER_REDACTED` (`'order.redacted'`)
- `ORDER_PURCHASE_HOLD_PLACED` (`'order.purchase_hold_placed'`)
- `ORDER_TAX_RATE_MISSING` (`'order.tax_rate_missing'`)
- `PURCHASE_HOLD_REVIEW_FLAGGED` (`'purchase_hold.review_flagged'`)
- `PURCHASE_HOLD_REVIEW_CLEARED` (`'purchase_hold.review_cleared'`)

## Relationships
- **`src/kernel/events.ts`**: Supplies the `DomainEventName` type. Every constant is checked against it at compile time.
- **Other files in the module** (services such as `announce.ts`, `cancel.ts`, `place.ts`, `status.ts`, `purchase-hold.ts` and `purchase-hold-records.ts`, plus `module.ts`, `index.ts`, `repository.ts` and the integration tests): These are the graph neighbors that connect to this file. The file itself doesn't show which of them import which constants. The doc comments say the constants exist so emitters and listeners can share them.

## Notes
- The file has no logic, only names. The payload shapes and channels are defined in `asyncapi.domain-events.yaml`, not here.
- The `purchase_hold.*` events use a different name prefix from the `order.*` events, but they are declared and exported from this module as well.
