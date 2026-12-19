---
source: src/modules/orders/module.ts
source_sha256: d08e1fa0f627e5a7a6d36a4c7969c0f6954cb488237bb0c243a282471274dbf0
context_sha256: 5c2b87306f2b1cf17d67ff2a7d5ad1db4edd2c9d920460797e0756ba31ada8b2
generated_at: 2026-12-19T11:42:58.744047+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/module.ts

## Purpose
Manifest entry for the `orders` module. It registers placed-order functionality (admin write and soft delete, plus each account reading back its own orders) with the kernel registry. It wires routes, jobs, config, rate limits, public webhook events, personal-data handling, event subscriptions, locales, templates and test scenarios. The file has no business logic. It delegates to `orderService` and sibling files.

## Key elements
- **`publicEvents`** maps internal domain events to webhook-visible events:
  - `ORDER_CREATED` → `order.created`
  - `ORDER_STATUS_CHANGED` → `order.paid`, only when `payload.to === 'paid'`. Any other transition produces `undefined`.
  - `ORDER_CANCELED` → `order.canceled`, with `orderId` and `cause`. The refund flag is not exposed.
  - `ORDER_REDACTED` → `order.redacted`
- **Default export** (`satisfies AppModule`) with these fields:
  - `name: 'orders'`
  - `mounts`: `/orders` (`router`) and `/purchase-holds` (`purchaseHoldRouter`)
  - `jobs`, `rateLimits` and `config: [ordersConfig.slice]`
  - `reencrypt: orderService.reencryptOrders`, because frozen addresses and notes are PII-encrypted
  - `staffReadPurposes`: maps `ordersAuditActions.ADMIN_ORDER_VIEWED` to the purpose "handling your order"
  - `accountView: orderService.heldAccountView`, the checkout pause shown in the cart banner
  - `personalData`, with three sections:
    - `orders`: `collect`, `erase` (detach, never delete, via `eraseUserOrders`) and `minimise` (`startOrderPiiClock`)
    - `orderTimeline`: `collect` only, in full including staff text and actors
    - `purchaseHold`: `collect` and `erase`
  - `subscribe()` registers three domain-event handlers (listed below)
  - `locales` and `templates`: directories next to the file
  - `scenario.shop`: the list of seeded order-state keys (e.g. `order.paid`, `order.shipped`, `order.partiallyFulfilled`, `order.withdrawal-open`, `order.mixedImageStates`)
- **`subscribe()` handlers:**
  - `RESERVATION_EXPIRED` → `orderService.expireReservationById`
  - `ORDER_CREATED` → `mailOrderPlaced`
  - `ORDER_CANCELED` → `mailOrderCanceled` and `considerPurchaseHold`, run together

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` and `PublicEventTarget` types. `webhooks` consumes `publicEvents` generically through `resolvePublicEvents`.
- **`src/kernel/events.ts`**: supplies `onDomainEvent` and `DomainEventMap`, which type the payloads.
- **`src/modules/inventory/index.ts`**: provides `RESERVATION_EXPIRED`. Inventory releases the units first. This module then cancels the order, because inventory cannot do that without importing orders.
- **`src/modules/orders/config.ts`** and **`src/modules/orders/audit.ts`**: provide `ordersConfig` (its `slice` is registered under `config`) and `ordersAuditActions`.
- **`src/modules/cart/module.ts`**: cart depends on this module, which keeps the import graph acyclic.
- **`src/modules/invoicing`**: depends on orders and reacts to `ORDER_STATUS_CHANGED` itself. This file has no import of or wiring for invoicing. The invoicing integration tests appear only as graph neighbors.

## Notes
- Event constants are imported from `./events` directly, not through the module's own barrel (per CLAUDE.md "Module barrels").
- The `users` module is reached through the `personalData` `erase` hook and through `userService.getById` in the services, never for a live account's authorization state.
- Expiry cancellation acts as `SYSTEM_ACTOR`, because the shop is cancelling and not the customer. `expireReservationById` calls back into `releaseForOrder`. That call finds the hold already released, so the two paths cannot double-release.
- `considerPurchaseHold` logs its own failure and never rejects, so it cannot stall the mail or the order's later events.
- Orders embed their own `orderLineProductSchema` copy of catalogue fields, not the `products` schema. The copy carries no live warehouse counter.
- Every `scenario.shop` state is produced by `scenarios/flows/shop-history.ts` driving real endpoints, not seeded. `tests/integration/scenarios/shop.test.ts` checks that the list matches what the runner recorded, in both directions.
- Shipping events are not published here. They are `delivery`'s own `shipment.*` pair.
