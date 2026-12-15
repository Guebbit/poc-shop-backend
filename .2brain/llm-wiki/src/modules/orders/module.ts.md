---
source: src/modules/orders/module.ts
source_sha256: d08e1fa0f627e5a7a6d36a4c7969c0f6954cb488237bb0c243a282471274dbf0
context_sha256: a04633d5b32a67d4ee890985800c2ac8c818f9af80e73fa57723c4803516a763
generated_at: 2026-12-14T13:22:07.074968+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/module.ts

## Purpose
Manifest entry for the `orders` module. It default-exports an object, checked with `satisfies AppModule`, that registers the module's routes, jobs, config, rate limits, public webhook events, personal-data hooks, event subscriptions, locales/templates and test scenario names with the kernel. The module covers placed orders: admin write and soft delete, plus each account reading its own orders.

## Key elements
- **`publicEvents`** maps domain events to webhook-visible events:
  - `ORDER_CREATED` → `order.created`
  - `ORDER_STATUS_CHANGED` → `order.paid`, only when `payload.to === 'paid'`. Any other transition returns `undefined`, so nothing is published.
  - `ORDER_CANCELED` → `order.canceled`, with `orderId` and `cause`
  - `ORDER_REDACTED` → `order.redacted`
- **Default export (`AppModule`)** has these fields:
  - `name: 'orders'`.
  - `mounts`: `/orders` (`router`) and `/purchase-holds` (`purchaseHoldRouter`).
  - `jobs`, `config` (`ordersConfig.slice`) and `rateLimits`.
  - `reencrypt`: `orderService.reencryptOrders`, because the frozen addresses and notes are PII-encrypted.
  - `staffReadPurposes`: maps `ADMIN_ORDER_VIEWED` to "handling your order".
  - `accountView`: `orderService.heldAccountView`, the checkout pause shown in the cart banner.
  - `personalData`, `subscribe`, `locales`, `templates` and `scenario`, described below.
- **`personalData` sections**:
  - `orders`: `collect` with `findOwnOrders`. `erase` with `eraseUserOrders` detaches the orders instead of deleting them, inside the hard-delete transaction. `minimise` with `startOrderPiiClock` only starts the PII clock.
  - `orderTimeline`: `collect` only, through `collectTimelineOf`. The timeline is exported in full, including staff text and actors. It has no `erase` of its own, because `eraseUserOrders` clears the actor.
  - `purchaseHold`: `collect` and `erase` (`collectPurchaseHold`, `erasePurchaseHold`).
- **`subscribe()`** registers three domain-event handlers:
  - `RESERVATION_EXPIRED` → `orderService.expireReservationById(orderId)`.
  - `ORDER_CREATED` → `mailOrderPlaced`.
  - `ORDER_CANCELED` → `mailOrderCanceled` and `considerPurchaseHold`, run together with `Promise.all`.
- **`scenario.shop`** lists the order states for the shop test scenario: pending, paid, shipped, partially fulfilled, on hold, delivered, withdrawal-window variants, canceled, soft-deleted, offline/transfer payment, and product-image variants.

## Relationships
- **`@kernel/registry`** supplies the `AppModule` and `PublicEventTarget` types. Its `resolvePublicEvents` lets the webhooks module read `publicEvents` generically instead of importing the order events by name.
- **`@kernel/events`** supplies `onDomainEvent` and `DomainEventMap`, used for the subscriptions and the typed public-event payloads.
- **`./events`** supplies `ORDER_CREATED`, `ORDER_CANCELED`, `ORDER_REDACTED` and `ORDER_STATUS_CHANGED`. They are imported directly, not through the module's own barrel.
- **`./config`**, **`./jobs`** and **`./audit`** supply `ordersConfig`, `ordersJobs` and `ordersAuditActions`.
- **`./rate-limits`**, **`./routes`**, **`./purchase-hold-routes`** and **`./services`** supply the rate limits, the two routers and `orderService`. They are not in the neighbor list.
- **`src/modules/inventory/index.ts`** supplies `RESERVATION_EXPIRED`. Orders cancels the order when a hold expires, because `inventory` cannot cancel an order without importing this module.
- **`module.yaml`** is a neighbor file and is not read here.
- **Invoicing and delivery integration tests** are graph neighbors. The module itself has no import of, or wiring for, `invoicing`. `invoicing` depends on orders and reacts to `ORDER_STATUS_CHANGED` on its own.
- **`products`, `users` and `cart`**, per the header: `products` is reached through `productService`, and `users` through the `personalData` hooks and a buyer lookup in the services. `cart` depends on orders, not the reverse.

## Notes
- The `RESERVATION_EXPIRED` handler acts as `SYSTEM_ACTOR`, because the shop is cancelling and not the customer. `expireReservationById` calls back into `releaseForOrder`, which finds the hold already released, so the two paths converge and cannot double-release.
- The `ORDER_CANCELED` handler runs the mail and the purchase-hold check in one handler. `considerPurchaseHold` logs its own failure and never rejects, so it cannot stall the mail or the order's later events.
- `order.status_changed` has no public event of its own. Only the transition to `paid` is published, as `order.paid`. Shipping events belong to `delivery`'s `shipment.*` pair.
- The refund flag on cancellation is a policy for `payments`. Webhook subscribers hear `payment.refunded` instead, so `order.canceled` carries only `orderId` and `cause`.
- Every `scenario.shop` entry is produced by driving the endpoints, through `scenarios/flows/shop-history.ts`. `tests/integration/scenarios/shop.test.ts` checks that the list matches what the runner recorded, in both directions. Adding or removing a state means updating both.
- Order lines copy product fields into the module's own `orderLineProductSchema`, not `products`' `productSchema`. The embedded copy therefore carries no live warehouse counter.
